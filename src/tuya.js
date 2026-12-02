import { createHmac, createHash } from 'node:crypto';

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const hmac = (key, s) => createHmac('sha256', key).update(s).digest('hex').toUpperCase();

export class TuyaClient {
  constructor({ host, clientId, secret }) {
    this.host = host;
    this.clientId = clientId;
    this.secret = secret;
    this.token = null;
    this.tokenExpires = 0;
  }

  async #request(method, path, { auth = true } = {}) {
    const t = Date.now().toString();
    const token = auth ? this.token : '';
    const stringToSign = [method, sha256(''), '', path].join('\n');
    const sign = hmac(this.secret, this.clientId + token + t + stringToSign);
    const res = await fetch(this.host + path, {
      method,
      headers: {
        client_id: this.clientId,
        sign,
        t,
        sign_method: 'HMAC-SHA256',
        ...(auth ? { access_token: token } : {}),
      },
    });
    const body = await res.json();
    if (!body.success) throw new Error(`Tuya ${path}: ${body.code} ${body.msg}`);
    return body.result;
  }

  async #ensureToken() {
    if (this.token && Date.now() < this.tokenExpires - 60_000) return;
    const r = await this.#request('GET', '/v1.0/token?grant_type=1', { auth: false });
    this.token = r.access_token;
    this.tokenExpires = Date.now() + r.expire_time * 1000;
  }

  /** Device info, including the `online` flag. */
  async device(id) {
    await this.#ensureToken();
    return this.#request('GET', `/v1.0/devices/${id}`);
  }

  /** Data points as [{code, value}, ...]. */
  async status(id) {
    await this.#ensureToken();
    return this.#request('GET', `/v1.0/devices/${id}/status`);
  }
}
