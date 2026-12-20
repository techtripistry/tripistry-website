import { getPayload, type Payload } from "payload";
import configPromise from "@payload-config";

let cachedPayload: Promise<Payload> | null = null;

export function getPayloadClient(): Promise<Payload> {
  if (!cachedPayload) {
    cachedPayload = getPayload({ config: configPromise }).catch((err) => {
      cachedPayload = null;
      throw err;
    });
  }
  return cachedPayload;
}
