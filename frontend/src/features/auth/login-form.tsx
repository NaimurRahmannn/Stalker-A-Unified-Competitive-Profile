"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { SubmitButton } from "./submit-button";
import { TextField } from "@/components/forms/text-field";
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";

export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login(values);
      toast.success("Welcome back!");
      router.push("/dashboard");
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "Check your username and password and try again."),
      });
    }
  });

  return (
    <form onSubmit={onSubmit} method="post" noValidate>
      <TextField
        required
        id="username"
        label="Username"
        placeholder="Enter your username"
        autoComplete="username"
        registration={register("username")}
        error={errors.username?.message}
      />
      <TextField
        required
        id="password"
        label="Password"
        type="password"
        placeholder="Enter your password"
        autoComplete="current-password"
        registration={register("password")}
        error={errors.password?.message}
      />

      <SubmitButton busy={isSubmitting} error={errors.root?.message}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </SubmitButton>
    </form>
  );
}
