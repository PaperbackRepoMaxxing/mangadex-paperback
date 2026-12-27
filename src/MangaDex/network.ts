import { BasicRateLimiter, type Request } from "@paperback/types";

// MangaDex allows about 5 requests per second per IP
export const mainRateLimiter = new BasicRateLimiter("main", {
  numberOfRequests: 4,
  bufferInterval: 1,
  ignoreImages: true,
});

export async function makeRequest(request: Request): Promise<string> {
  const [response, buffer] = await Application.scheduleRequest(request);

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Request to ${request.url} failed with status ${response.status}`);
  }

  return Application.arrayBufferToUTF8String(buffer);
}
