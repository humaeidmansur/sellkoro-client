"use client";

import { useEffect, useState } from "react";
import { ApiRequestError } from "@/lib/api";

export type PublicResourceState<T> =
  | { status: "loading"; data: undefined; error: undefined }
  | { status: "success"; data: T; error: undefined }
  | { status: "error"; data: undefined; error: Error };

export function usePublicResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
): PublicResourceState<T> {
  const [state, setState] = useState<PublicResourceState<T>>({
    status: "loading",
    data: undefined,
    error: undefined,
  });

  useEffect(() => {
    const controller = new AbortController();

    void load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ status: "success", data, error: undefined });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const normalized =
          error instanceof Error
            ? error
            : new ApiRequestError("Could not load marketplace data.");
        setState({ status: "error", data: undefined, error: normalized });
      });

    return () => controller.abort();
  }, [load]);

  return state;
}
