import {eligibleProviders} from './zero-cost-policy.mjs';
export function createProviderRegistry(config) {
  if (!Array.isArray(config)) throw new TypeError('Trusted provider configuration required');
  const ids = new Set();
  const records = config.map(p => {
    if (!p || typeof p.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(p.id) || ids.has(p.id) || !Array.isArray(p.capabilities) || !p.capabilities.length || !p.capabilities.every(c=>typeof c==='string' && c.length>0)) throw new Error('Invalid provider configuration');
    ids.add(p.id);
    return Object.freeze({...p,capabilities:Object.freeze([...p.capabilities])});
  });
  return Object.freeze({
    eligible(capability, now=Date.now()) {
      return eligibleProviders(records.filter(p=>p.capabilities.includes(capability)),now).map(p=>({id:p.id,kind:p.kind,externalCostMicros:p.externalCostMicros}));
    }
  });
}
