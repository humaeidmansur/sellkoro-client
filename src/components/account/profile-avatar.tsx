"use client";

import Image from "next/image";
import { safeImageUrl } from "@/lib/api";
import { useI18n } from "@/i18n/LanguageProvider";

interface ProfileAvatarProps {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  size?: "small" | "large";
}

function initials(name?: string | null, email?: string | null): string {
  const cleanName = name?.trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/);
    return parts.length > 1
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }
  return email?.trim().charAt(0).toUpperCase() || "S";
}

export function ProfileAvatar({
  name,
  email,
  image,
  size = "small",
}: ProfileAvatarProps) {
  const { t } = useI18n();
  const source = image?.startsWith("blob:")
    ? image
    : safeImageUrl(image);
  const label = name?.trim() || email?.trim() || t("account.avatarLabel");

  return (
    <span
      aria-label={label}
      className={`profile-avatar profile-avatar-${size}`}
      role="img"
    >
      {source ? (
        <Image
          alt=""
          className="profile-avatar-image"
          height={size === "large" ? 88 : 34}
          src={source}
          unoptimized
          width={size === "large" ? 88 : 34}
        />
      ) : (
        <span aria-hidden="true">{initials(name, email)}</span>
      )}
    </span>
  );
}
