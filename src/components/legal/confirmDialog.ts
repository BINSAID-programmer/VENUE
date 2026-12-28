export interface ConfirmOptions {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button for deletes. Default: true when the message mentions delete/remove. */
  danger?: boolean;
}

export interface ConfirmRequest extends ConfirmOptions {
  message: string;
  resolve: (ok: boolean) => void;
}

/** Nicer replacement for window.confirm(): `if (!await confirmDialog('Delete it?'))) return;` */
export function confirmDialog(message: string, opts: ConfirmOptions = {}): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    window.dispatchEvent(new CustomEvent<ConfirmRequest>('venue:confirm', { detail: { message, ...opts, resolve } }));
  });
}
