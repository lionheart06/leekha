// Not crypto.randomUUID, which is missing over plain HTTP (phone testing on a LAN).
export const newId = () => Math.random().toString(36).slice(2, 12);
