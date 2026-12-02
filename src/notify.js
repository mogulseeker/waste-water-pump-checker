import { config } from './config.js';

export async function notify(title, message, { priority = 'default', tags = '' } = {}) {
  console.log(`[notify] ${title}: ${message}`);
  if (!config.ntfyTopic) return;
  try {
    await fetch(`${config.ntfyServer}/${config.ntfyTopic}`, {
      method: 'POST',
      headers: { Title: title, Priority: priority, Tags: tags },
      body: message,
    });
  } catch (e) {
    console.error('[notify] failed:', e.message);
  }
}
