// Prints the device's info and data points so we can pick the "power" one.
import { config } from './config.js';
import { TuyaClient } from './tuya.js';

const { host, clientId, secret, deviceId } = config.tuya;
if (!clientId || !secret || !deviceId) {
  console.error('Set TUYA_CLIENT_ID, TUYA_CLIENT_SECRET and TUYA_DEVICE_ID in .env first.');
  process.exit(1);
}
const t = new TuyaClient({ host, clientId, secret });
const d = await t.device(deviceId);
console.log('name:', d.name, '| online:', d.online, '| category:', d.category);
console.log('data points:');
for (const s of await t.status(deviceId)) console.log(`  ${s.code} = ${JSON.stringify(s.value)}`);
