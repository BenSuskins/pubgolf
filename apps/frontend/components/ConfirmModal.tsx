"use client";

import { useRef } from "react";
import { BottomSheet } from "./ui/BottomSheet";
import { Button } from "./ui/Button";

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function ConfirmModal({
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmModalProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <BottomSheet
      title={title}
      onClose={onCancel}
      locked={loading}
      initialFocusRef={cancelButtonRef}
    >
      <p className="mb-5 text-[var(--color-text-secondary)]">{message}</p>
      <div className="space-y-3">
        <Button
          onClick={onConfirm}
          disabled={loading}
          loading={loading}
          className="w-full"
        >
          {loading ? "Processing..." : confirmText}
        </Button>
        <Button
          ref={cancelButtonRef}
          onClick={onCancel}
          disabled={loading}
          variant="secondary"
          className="w-full"
        >
          {cancelText}
        </Button>
      </div>
    </BottomSheet>
  );
}
