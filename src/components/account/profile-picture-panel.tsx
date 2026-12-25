"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ImagePlus, LoaderCircle, RotateCcw, Trash2 } from "lucide-react";
import { ProfileAvatar } from "@/components/account/profile-avatar";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/hooks/use-auth";
import { authenticatedFetch, AuthTokenError } from "@/lib/auth-token";

const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 3 * 1024 * 1024;

interface LocalPreview {
  file: File;
  url: string;
}

export function ProfilePicturePanel() {
  const { user, refetch } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<LocalPreview | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [removing, setRemoving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setError("");
    setMessage("");
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setPreview(null);
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setPreview(null);
      setError("Choose an image smaller than 3 MB.");
      return;
    }
    setPreview({ file, url: URL.createObjectURL(file) });
  }

  function discardPreview() {
    setPreview(null);
    setError("");
    setMessage("");
  }

  async function savePicture() {
    if (!preview) return;
    setError("");
    setMessage("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("image", preview.file);
      const response = await authenticatedFetch("/uploads/profile", { method: "POST", body });
      const payload = await response.json().catch(() => undefined) as { data?: { image?: string }; message?: string } | undefined;
      if (!response.ok || !payload?.data?.image) throw new Error(payload?.message || "The profile picture could not be uploaded.");
      const result = await authClient.updateUser({ image: payload.data.image });
      if (result.error) throw new Error(result.error.message || "The profile picture could not be saved.");
      setPreview(null);
      await refetch();
      setMessage("Your profile picture was saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The profile picture could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  async function removePicture() {
    setError("");
    setMessage("");
    setRemoving(true);
    try {
      const cleanup = await authenticatedFetch("/uploads/profile", { method: "DELETE" });
      if (cleanup.status === 401) throw new AuthTokenError("Your session has expired. Please sign in again.");
      const result = await authClient.updateUser({ image: null });
      if (result.error) {
        setError(result.error.message || "The profile picture could not be removed.");
        return;
      }
      setPreview(null);
      await refetch();
      setMessage("Your saved profile picture was removed.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The profile picture could not be removed.",
      );
    } finally {
      setRemoving(false);
    }
  }

  const savedImage = user?.image ?? null;

  return (
    <section aria-labelledby="profile-picture-title" className="profile-picture-panel">
      <div className="profile-picture-heading">
        <div>
          <p className="eyebrow">Your account</p>
          <h2 id="profile-picture-title">Profile picture</h2>
        </div>
        <ProfileAvatar
          email={user?.email}
          image={preview?.url ?? savedImage}
          name={user?.name}
          size="large"
        />
      </div>

      <p className="profile-picture-help">
        Choose a photo to preview it. JPEG, PNG, or WebP files up to 3 MB are accepted.
      </p>

      {preview ? (
        <div className="profile-preview-details">
          <Image
            alt={`Preview of ${preview.file.name}`}
            className="profile-preview-image"
            height={56}
            src={preview.url}
            unoptimized
            width={56}
          />
          <div className="profile-preview-copy">
            <strong>{preview.file.name}</strong>
            <span>{(preview.file.size / (1024 * 1024)).toFixed(2)} MB · Preview only</span>
          </div>
          <button
            aria-label="Discard selected picture preview"
            className="profile-icon-button"
            onClick={discardPreview}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={16} />
          </button>
        </div>
      ) : null}

      {error ? <p className="profile-feedback profile-feedback-error" role="alert">{error}</p> : null}
      {message ? <p className="profile-feedback profile-feedback-success" role="status">{message}</p> : null}

      <div className="profile-picture-actions">
        <button
          className="profile-file-picker"
          onClick={() => fileInput.current?.click()}
          type="button"
        >
          <ImagePlus aria-hidden="true" size={16} />
          {savedImage ? "Choose a replacement" : "Choose a picture"}
        </button>
        <input
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choose a profile picture"
          className="profile-file-input"
          onChange={chooseFile}
          ref={fileInput}
          type="file"
        />
        {savedImage ? (
          <button
            className="profile-remove-button"
            disabled={removing}
            onClick={() => void removePicture()}
            type="button"
          >
            {removing ? (
              <LoaderCircle aria-hidden="true" className="auth-spinner" size={16} />
            ) : (
              <Trash2 aria-hidden="true" size={16} />
            )}
            {removing ? "Removing..." : "Remove saved picture"}
          </button>
        ) : null}
      </div>

      {preview ? <p className="profile-upload-unavailable">This image will be stored securely and saved to your Better Auth profile when image storage is configured.</p> : null}
      {preview ? <button className="profile-file-picker" disabled={uploading} onClick={() => void savePicture()} type="button">{uploading ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={16} /> : <ImagePlus aria-hidden="true" size={16} />}{uploading ? "Uploading…" : "Save profile picture"}</button> : null}
    </section>
  );
}
