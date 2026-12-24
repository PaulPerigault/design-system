/** Contrôles TLS : version, échange de clés et courbe de la clé du certificat. */

// Un refus n'est prouvé que par une alerte du serveur, pas par une panne de connexion.
const ALERT = /alert/i;
const CERTIFICATE_CURVE = 'secp384r1';

/** @typedef {(options?: object) => Promise<{ protocol: string, curve?: string }>} Handshake */

/**
 * @param {Handshake} handshake
 * @param {string} label
 * @param {object} options
 * @returns {Promise<string[]>}
 */
async function refused(handshake, label, options) {
  try {
    await handshake(options);
    return [`${label} : accepté, un refus est attendu`];
  } catch (error) {
    const reason = `${error.code} ${error.message}`;
    return ALERT.test(reason) ? [] : [`${label} : échec sans alerte du serveur (${reason})`];
  }
}

/**
 * @param {Handshake} handshake
 * @returns {Promise<string[]>}
 */
async function hybridAccepted(handshake) {
  try {
    const { protocol, curve } = await handshake({ ecdhCurve: 'X25519MLKEM768' });
    const failures = protocol === 'TLSv1.3' ? [] : [`protocole négocié : ${protocol}`];
    if (curve !== CERTIFICATE_CURVE) failures.push(`courbe du certificat : ${curve}`);
    return failures;
  } catch (error) {
    return [`X25519MLKEM768 refusé : ${error.message}`];
  }
}

/**
 * @param {Handshake} handshake
 * @returns {Promise<string[]>} échecs
 */
export async function checkTls(handshake) {
  const legacy = { minVersion: 'TLSv1.2', maxVersion: 'TLSv1.2' };
  return [
    ...(await hybridAccepted(handshake)),
    ...(await refused(handshake, 'TLS 1.2', legacy)),
    ...(await refused(handshake, 'P-256 seul', { ecdhCurve: 'prime256v1' })),
  ];
}
