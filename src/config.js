import { readFileSync, existsSync } from 'node:fs';

// Minimal .env loader so the project needs no dependencies.
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

const env = process.env;

export const config = {
  port: Number(env.PORT ?? 8080),
  pollSeconds: Number(env.POLL_SECONDS ?? 60),
  // Consecutive readings that must agree before a state change is believed.
  confirmReadings: Number(env.CONFIRM_READINGS ?? 2),
  simulate: env.SIMULATE === '1',
  tuya: {
    host: env.TUYA_HOST ?? 'https://openapi.tuyaus.com', // Western America
    clientId: env.TUYA_CLIENT_ID,
    secret: env.TUYA_CLIENT_SECRET,
    deviceId: env.TUYA_DEVICE_ID,
    // Which data point means "power is on", and its value. Unknown until the
    // device is paired: run `npm run discover`. If unset, "online" is used.
    statusCode: env.TUYA_STATUS_CODE || null,
    okValue: env.TUYA_OK_VALUE ?? 'true',
  },
  ntfyTopic: env.NTFY_TOPIC || null,
  ntfyServer: env.NTFY_SERVER ?? 'https://ntfy.sh',
};
