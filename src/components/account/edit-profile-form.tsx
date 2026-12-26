"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/i18n/LanguageProvider";

export function EditProfileForm() {
  const { t } = useI18n();
  const { user, refetch } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function startEdit() {
    setName(user?.name ?? "");
    setError("");
    setMessage("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 120) {
      setError(t("editProfile.nameError"));
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await authClient.updateUser({ name: trimmed });
      if (result.error) throw new Error(result.error.message || t("editProfile.profileError"));
      await refetch();
      setMessage(t("editProfile.profileMessage"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("editProfile.profileError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="edit-profile-title" className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-[0_8px_22px_rgb(7_59_49/6%)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="edit-profile-title" className="m-0 text-[1rem] font-bold text-base-content">{t("editProfile.title")}</h2>
          <p className="mt-1 mb-0 text-[0.76rem] leading-[1.55] text-base-content/70">
            {t("editProfile.description")}
          </p>
        </div>
        <button
          className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-base-300 bg-base-200 px-3.5 text-[0.76rem] font-semibold text-base-content transition hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-55"
          disabled={busy}
          onClick={startEdit}
          type="button"
        >
          {t("editProfile.editButton")}
        </button>
      </div>
      <form className="mt-4 grid gap-3" onSubmit={(event) => { void save(event); }}>
        <div className="grid min-w-0 gap-1.5">
          <label className="text-[0.72rem] font-bold text-base-content" htmlFor="edit-profile-name">{t("editProfile.nameLabel")}</label>
          <input
            autoComplete="name"
            className="min-h-[45px] w-full rounded-[0.85rem] border border-border-soft bg-base-200 px-3.5 text-[0.8rem] text-base-content outline-0 placeholder:text-base-content/50 focus:border-primary focus:outline-2 focus:outline-primary/20"
            id="edit-profile-name"
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            value={name}
          />
        </div>
        {error ? <p className="m-0 rounded-[0.75rem] border border-error/40 bg-error/10 px-3.5 py-3 text-[0.73rem] font-bold text-error" role="alert">{error}</p> : null}
        {message ? <p className="m-0 rounded-[0.75rem] border border-emerald/30 bg-emerald/10 px-3.5 py-3 text-[0.73rem] font-bold text-emerald" role="status">{message}</p> : null}
        <button
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-emerald bg-emerald px-4 text-[0.78rem] font-semibold text-base-100 transition hover:-translate-y-px hover:bg-emerald-light disabled:cursor-not-allowed disabled:opacity-55"
          disabled={busy}
          type="submit"
        >
          {busy ? t("editProfile.saving") : t("editProfile.save")}
        </button>
      </form>
    </section>
  );
}
