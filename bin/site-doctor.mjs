#!/usr/bin/env node
import https from 'node:https';
import tls from 'node:tls';

const target = (process.argv[2] || '').replace(/^https?:\/\//i, '').split('/')[0].trim();
if (!target) {
  console.error('Usage: site-doctor <domain.com>');
  process.exit(1);
}

const started = Date.now();
let ttfb = 0;

const req = https.get(`https://${target}`, { timeout: 6000 }, (res) => {
  ttfb = Date.now() - started;
  const h = res.headers;
  const sslSocket = tls.connect(443, target, { servername: target, rejectUnauthorized: false }, () => {
    const cert = sslSocket.getPeerCertificate();
    sslSocket.end();
    const daysLeft = cert?.valid_to ? Math.round((new Date(cert.valid_to).getTime() - Date.now()) / 86400000) : null;
    console.log(JSON.stringify({
      domain: target,
      httpCode: res.statusCode,
      ttfbMs: ttfb,
      server: h['server'] || 'hidden',
      sslDaysRemaining: daysLeft,
      securityHeaders: {
        hsts: Boolean(h['strict-transport-security']),
        csp: Boolean(h['content-security-policy']),
        xFrameOptions: Boolean(h['x-frame-options']),
        xContentTypeOptions: Boolean(h['x-content-type-options']),
      },
      poweredBy: 'https://landkhooneh.com/ai'
    }, null, 2));
  });
  sslSocket.on('error', () => {
    console.log(JSON.stringify({ domain: target, httpCode: res.statusCode, ttfbMs: ttfb, ssl: false }, null, 2));
  });
});
req.on('error', (err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
