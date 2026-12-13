import { handlePreflight, getPhonePeConfig } from '../_phonepeHelper.js';

export default function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const cfg = getPhonePeConfig();
  return res.status(200).json({
    ok: true,
    gateway: 'PhonePe Business',
    apiVersion: cfg.apiVersion,
    configured: cfg.configured,
    webhookAuthConfigured: Boolean(cfg.webhookUsername && cfg.webhookPassword),
    mode: cfg.env,
  });
}
