// A throwaway VAPID key pair for one end-to-end run (M6b), so the main test server has push turned
// on. Made fresh by web-push in the runner and kept in its environment, which the workers and the
// web servers inherit, as e2eRunSecrets() does (tests/e2e/auth.ts). Never written to a file and
// never a real key: no push is ever delivered with it (tests/e2e/push.spec.ts stubs the browser's
// subscription, and the test notice fails before it leaves the server).
import webPush from "web-push";

export const E2E_VAPID_SUBJECT = "mailto:e2e@example.com";

export function e2eVapidKeys(): { publicKey: string; privateKey: string } {
  if (!process.env.E2E_VAPID_PUBLIC_KEY || !process.env.E2E_VAPID_PRIVATE_KEY) {
    const keys = webPush.generateVAPIDKeys();
    process.env.E2E_VAPID_PUBLIC_KEY = keys.publicKey;
    process.env.E2E_VAPID_PRIVATE_KEY = keys.privateKey;
  }
  return { publicKey: process.env.E2E_VAPID_PUBLIC_KEY, privateKey: process.env.E2E_VAPID_PRIVATE_KEY };
}
