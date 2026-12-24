"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { ArrowRight, Loader2 } from "lucide-react";
import {
  connectPlatformSchema,
  type ConnectPlatformFormValues,
} from "@/features/platforms/schemas";

type ConnectPlatformFormProps = {
  availablePlatforms: readonly ConnectPlatformFormValues["platform"][];
  onConnect: (values: ConnectPlatformFormValues) => Promise<boolean>;
};

const platformLabels = {
  codeforces: "Codeforces",
  atcoder: "AtCoder",
  leetcode: "LeetCode",
  ctftime: "CTFtime",
  kaggle: "Kaggle",
};
const fieldClass = "h-10 w-full min-w-0 rounded-lg border border-card-rule bg-white px-3 text-sm text-sidebar-ink";

export function ConnectPlatformForm({ availablePlatforms, onConnect }: ConnectPlatformFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ConnectPlatformFormValues>({
    resolver: zodResolver(connectPlatformSchema),
    defaultValues: { platform: availablePlatforms[0] ?? "codeforces", handle: "" },
  });
  const selectedPlatform = useWatch({ control, name: "platform" });
  const isCTFtime = selectedPlatform === "ctftime";
  const isKaggle = selectedPlatform === "kaggle";

  useEffect(() => {
    if (availablePlatforms[0] && !availablePlatforms.includes(selectedPlatform)) {
      setValue("platform", availablePlatforms[0]);
    }
  }, [availablePlatforms, selectedPlatform, setValue]);

  const submit = handleSubmit(async (values) => {
    if (!availablePlatforms.includes(values.platform)) return;
    if (await onConnect(values)) reset();
  });

  return (
    <section id="connect-platform" aria-labelledby="connect-platform-heading" className="min-w-0 rounded-xl border border-card-rule bg-panel px-4 py-5 sm:px-5">
      <h2 id="connect-platform-heading" className="font-display text-xl font-semibold tracking-[-0.02em]">Connect a platform</h2>

      <form onSubmit={submit} className="mt-4 grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(8rem,12rem)_minmax(0,1fr)_auto]" noValidate>
        <div className="min-w-0">
          <label htmlFor="platform" className="mb-1 block text-xs font-medium text-sidebar-muted">Platform</label>
          <select id="platform" className={fieldClass} {...register("platform")}>
            {availablePlatforms.map((platform) => <option key={platform} value={platform}>{platformLabels[platform]}</option>)}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="handle" className="mb-1 block text-xs font-medium text-sidebar-muted">
            {isCTFtime ? "Team ID" : isKaggle ? "Kaggle username or profile URL" : "Handle"}
          </label>
          <input
            id="handle"
            type="text"
            inputMode={isCTFtime ? "numeric" : "text"}
            autoComplete="off"
            spellCheck={false}
            placeholder={isCTFtime ? "e.g. 1005" : isKaggle ? "e.g. alexisbcook" : "Enter your platform handle"}
            aria-invalid={!!errors.handle}
            aria-describedby={errors.handle ? "platform-handle-error" : undefined}
            className={fieldClass}
            {...register("handle")}
          />
          {errors.handle ? (
            <p id="platform-handle-error" role="alert" className="mt-1 text-xs font-medium text-rose-800">{errors.handle.message}</p>
          ) : null}
        </div>

        <button type="submit" disabled={isSubmitting} className="ui-button ui-button-lg ui-button-primary justify-self-start sm:mt-5">
          {isSubmitting ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <ArrowRight aria-hidden="true" className="size-4" />}
          {isSubmitting ? "Connecting…" : "Connect"}
        </button>
      </form>
    </section>
  );
}
