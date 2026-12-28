import type { LegalPage } from '../guest/GuestLegalTab';

/** Open a legal page in a popup from anywhere in the app. */
export function openLegal(page: LegalPage) {
  window.dispatchEvent(new CustomEvent('venue:open-legal', { detail: page }));
}
