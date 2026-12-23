/**
 * Coordination de l'envoi du code de vérification entre le SERVEUR
 * (inscription, connexion) et la page /verify (envoi automatique à l'arrivée).
 *
 * Le serveur pose une marque dans sessionStorage quand c'est LUI qui a envoyé
 * un code : la page /verify voit la marque et ne renvoie pas un second
 * e-mail (createVerificationCode invaliderait le premier). Sans marque,
 * /verify envoie à l'arrivée — c'est le filet de sécurité pour les parcours
 * qui n'ont pas passé par un envoi serveur (bannière, onglet neuf…).
 */

export function autoSendKey(email: string): string {
  return `planb_verify_sent:${email.trim().toLowerCase()}`
}

/** Le serveur vient d'envoyer un code à cette adresse depuis cet onglet. */
export function markCodeJustSent(email: string): void {
  try {
    sessionStorage.setItem(autoSendKey(email), String(Date.now()))
  } catch {
    /* stockage indisponible : /verify fera son propre envoi */
  }
}

/** Un code a-t-il déjà été envoyé depuis cet onglet pour cette adresse ? */
export function codeAlreadySent(email: string): boolean {
  try {
    return Boolean(sessionStorage.getItem(autoSendKey(email)))
  } catch {
    /* stockage indisponible : on laisse /verify envoyer */
    return false
  }
}

/** Libère la marque posée PAR CET ONGLET (échec d'envoi → nouvelle tentative). */
export function clearOwnSendMark(email: string): void {
  try {
    sessionStorage.removeItem(autoSendKey(email))
  } catch {
    /* rien à libérer */
  }
}
