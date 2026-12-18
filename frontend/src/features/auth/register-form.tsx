"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { SubmitButton } from "./submit-button";
import styles from "./auth.module.css";
import { TextField } from "@/components/forms/text-field";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/features/auth/schemas";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";

export function RegisterForm() {
  const router = useRouter();
  const { register: registerUser } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      full_name: "",
      password: "",
      password_confirm: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerUser(values);
      toast.success("Account created. Welcome to STALKER!");
      router.push("/dashboard");
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "Could not create your account. Please try again."),
      });
    }
  });

  return (
    <form onSubmit={onSubmit} method="post" noValidate>
      <div className={styles.pair}>
        <TextField
          required
          id="full_name"
          label="Full name"
          placeholder="Ada Lovelace"
          autoComplete="name"
          registration={register("full_name")}
          error={errors.full_name?.message}
        />
        <TextField
          required
          id="username"
          label="Username"
          placeholder="adalovelace"
          autoComplete="username"
          registration={register("username")}
          error={errors.username?.message}
        />
      </div>
      <TextField
        required
        id="email"
        label="Email address"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        registration={register("email")}
        error={errors.email?.message}
      />
      <TextField
        required
        id="password"
        label="Password"
        type="password"
        placeholder="At least 8 characters"
        autoComplete="new-password"
        registration={register("password")}
        error={errors.password?.message}
      />
      <TextField
        required
        id="password_confirm"
        label="Confirm password"
        type="password"
        placeholder="Re-enter your password"
        autoComplete="new-password"
        registration={register("password_confirm")}
        error={errors.password_confirm?.message}
      />

      <SubmitButton busy={isSubmitting} error={errors.root?.message}>
        {isSubmitting ? "Creating account…" : "Create account"}
      </SubmitButton>
    </form>
  );
}
