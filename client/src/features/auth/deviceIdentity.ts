const DB_NAME = "transport-device-identity";
const STORE_NAME = "identity";
const ID_KEY = "primary";

interface DeviceIdentity { deviceId: string; privateKey: CryptoKey; publicKey: string }

const openDb = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const read = async (): Promise<DeviceIdentity | undefined> => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(ID_KEY);
    request.onsuccess = () => resolve(request.result as DeviceIdentity | undefined);
    request.onerror = () => reject(request.error);
  });
};

const write = async (identity: DeviceIdentity) => {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).put(identity, ID_KEY);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

const toBase64Url = (bytes: ArrayBuffer | Uint8Array) => {
  const array = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  array.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
};

export const getDeviceIdentity = async (): Promise<DeviceIdentity> => {
  if (!globalThis.crypto?.subtle || !globalThis.indexedDB) throw new Error("This browser does not support secure device registration. Use a current browser in a secure connection.");
  const existing = await read();
  if (existing) return existing;
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  const spki = await crypto.subtle.exportKey("spki", pair.publicKey);
  const publicKey = `-----BEGIN PUBLIC KEY-----\n${btoa(String.fromCharCode(...new Uint8Array(spki))).match(/.{1,64}/g)?.join("\n")}\n-----END PUBLIC KEY-----`;
  const identity = { deviceId: crypto.randomUUID(), privateKey: pair.privateKey, publicKey };
  await write(identity);
  return identity;
};

export const signDeviceMessage = async (message: string, privateKey?: CryptoKey) => {
  const key = privateKey ?? (await getDeviceIdentity()).privateKey;
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(message));
  return toBase64Url(signature);
};

export const deviceMetadata = () => {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Unknown";
  const browserVersion = ua.match(/(?:Edg|Firefox|Chrome|Version)\/([\d.]+)/)?.[1];
  const operatingSystem = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown";
  const deviceType = /iPad|Tablet/.test(ua) ? "tablet" : /Mobile|Android|iPhone/.test(ua) ? "mobile" : "desktop";
  return { device: { deviceName: `${operatingSystem} ${deviceType}`, browser, browserVersion, operatingSystem, deviceType } as const };
};

export const signApiRequest = async (method: string, requestPath: string, token: string) => {
  const identity = await getDeviceIdentity();
  const timestamp = String(Date.now());
  const nonce = crypto.randomUUID();
  const signature = await signDeviceMessage(`${method.toUpperCase()}\n${requestPath}\n${timestamp}\n${nonce}\n${token}`, identity.privateKey);
  return { deviceId: identity.deviceId, timestamp, nonce, signature };
};
