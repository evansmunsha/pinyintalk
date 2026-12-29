// A small description of the web-push package for TypeScript. Only the parts this app uses (lib/phone-alerts.ts).
declare module "web-push" {
  export type PushTarget = { endpoint: string; keys: { p256dh: string; auth: string } };
  export type PushOptions = {
    vapidDetails: { subject: string; publicKey: string; privateKey: string };
    /** Seconds the push service keeps trying when the phone is off. */
    TTL?: number;
    /** Milliseconds without an answer before it gives up. */
    timeout?: number;
    urgency?: "very-low" | "low" | "normal" | "high";
  };
  export function sendNotification(target: PushTarget, payload: string, options: PushOptions): Promise<{ statusCode: number }>;
}
