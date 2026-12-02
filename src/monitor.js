import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { config } from './config.js';
import { TuyaClient } from './tuya.js';
import { notify } from './notify.js';

const STATE_FILE = 'data/state.json';

const fmtDuration = (ms) => {
  const m = Math.round(ms / 60_000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

function load() {
  if (existsSync(STATE_FILE)) return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  return { power: 'unknown', since: null, lastCheck: null, lastError: null, events: [] };
}

function save(state) {
  mkdirSync('data', { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

export class Monitor {
  constructor() {
    this.state = load();
    this.pending = { value: null, count: 0 };
    this.simulated = 'up';
    const { host, clientId, secret } = config.tuya;
    this.tuya = config.simulate ? null : new TuyaClient({ host, clientId, secret });
  }

  /** Returns 'up' or 'down'. Throws if the cloud can't be reached. */
  async read() {
    if (config.simulate) return this.simulated;
    const { deviceId, statusCode, okValue } = config.tuya;
    if (!statusCode) {
      const d = await this.tuya.device(deviceId);
      return d.online ? 'up' : 'down';
    }
    const dp = (await this.tuya.status(deviceId)).find((s) => s.code === statusCode);
    if (!dp) throw new Error(`data point "${statusCode}" not reported by device`);
    return String(dp.value) === okValue ? 'up' : 'down';
  }

  async poll() {
    const now = Date.now();
    this.state.lastCheck = now;
    let reading;
    try {
      reading = await this.read();
      this.state.lastError = null;
    } catch (e) {
      this.state.lastError = e.message;
      console.error('[poll]', e.message);
      save(this.state);
      return;
    }

    if (reading === this.state.power) {
      this.pending = { value: null, count: 0 };
    } else {
      this.pending.count = this.pending.value === reading ? this.pending.count + 1 : 1;
      this.pending.value = reading;
      if (this.pending.count >= config.confirmReadings || this.state.power === 'unknown') {
        await this.transition(reading, now);
        this.pending = { value: null, count: 0 };
      }
    }
    save(this.state);
  }

  async transition(next, now) {
    const prev = this.state.power;
    const since = this.state.since;
    this.state.power = next;
    this.state.since = now;
    if (prev === 'unknown') return; // first reading, nothing to report

    if (next === 'down') {
      this.state.events.unshift({ start: now, end: null });
      await notify('Pump power is OUT', 'The pump circuit lost power. Check the pump.', {
        priority: 'urgent',
        tags: 'rotating_light',
      });
    } else {
      const ev = this.state.events[0];
      if (ev && !ev.end) ev.end = now;
      await notify(
        'Pump power is back',
        `Power was out for ${fmtDuration(now - since)}. Confirm the pump restarted.`,
        { priority: 'high', tags: 'white_check_mark' },
      );
    }
    this.state.events = this.state.events.slice(0, 200);
  }

  start() {
    this.poll();
    setInterval(() => this.poll(), config.pollSeconds * 1000);
  }
}
