// Invitation à installer l'app sur l'écran d'accueil du téléphone.

const IOS = /iPhone|iPad|iPod/;

// 'aucun' | 'android' (bouton natif) | 'ios' (instructions manuelles).
export function modeInstallation({ standalone, userAgent = '', invitationDisponible, masquee, tactile } = {}) {
  if (standalone || masquee) return 'aucun';
  if (invitationDisponible) return 'android';
  // iPadOS se présente en « Macintosh » : seul l'écran tactile le distingue d'un Mac.
  if (IOS.test(userAgent) || (/Macintosh/.test(userAgent) && tactile === true)) return 'ios';
  return 'aucun';
}

export function estInstallee() {
  try {
    return Boolean(globalThis.matchMedia?.('(display-mode: standalone)').matches)
      || globalThis.navigator?.standalone === true;
  } catch {
    return false;
  }
}
