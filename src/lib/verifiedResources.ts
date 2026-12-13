export interface SafetyResource {
  icon: string;
  title: string;
  content: string;
}

// Paid guidance is held only in memory after Cloud verifies the purchase.
const verifiedResources: SafetyResource[] = [];

export function getVerifiedResources(): SafetyResource[] {
  return verifiedResources;
}

export function setVerifiedResources(resources: SafetyResource[]) {
  verifiedResources.splice(0, verifiedResources.length, ...resources);
}

export function clearVerifiedResources() {
  verifiedResources.splice(0, verifiedResources.length);
}
