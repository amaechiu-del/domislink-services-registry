import { CENTRES } from '../sdk/integrations.mjs';

export const capabilities = Object.entries(CENTRES).map(([id, centre]) => ({
  id,
  name: centre.name,
  required: centre.required
}));

export const lifecycles = ['planned', 'discovery', 'development', 'migration', 'ready', 'retired'];

const serviceFields = 'id, name, category, lifecycle, repository, base_url, environment, owner, updated_at';
const machineFields = 'id, name, category, lifecycle, environment, updated_at';
const placeholders=ids=>ids.map(()=>'?').join(',');

export async function listServices(db, params, allowedServices=null) {
  const machine=Array.isArray(allowedServices);
  const query = (params.get('q') ?? '').trim();
  const capability = params.get('capability');
  const category = params.get('category');
  const lifecycle = params.get('lifecycle');
  const environment = params.get('environment');
  const limit = Number(params.get('limit') ?? 250);
  const cursor = params.get('cursor');
  if (query.length > 120 || category?.length > 64 || environment?.length > 64 ||
      (lifecycle !== null && !lifecycles.includes(lifecycle)) ||
      (capability !== null && !Object.hasOwn(CENTRES, capability)) ||
      !Number.isInteger(limit) || limit < 1 || limit > 250 || cursor?.length > 64) {
    return null;
  }

  const conditions = [];
  const values = [];
  if(machine){
    if(!allowedServices.length)return {services:[],nextCursor:null};
    conditions.push('id IN ('+placeholders(allowedServices)+')');values.push(...allowedServices);
  }
  if (query) {
    conditions.push(machine?'(instr(lower(id), lower(?)) OR instr(lower(name), lower(?)))':'(instr(lower(id), lower(?)) OR instr(lower(name), lower(?)) OR instr(lower(repository), lower(?)))');
    values.push(query,query,...(machine?[]:[query]));
  }
  for (const [column, value] of Object.entries({ category, lifecycle, environment })) {
    if (value !== null) {
      conditions.push(`${column} = ?`);
      values.push(value);
    }
  }
  if (capability !== null) {
    conditions.push('EXISTS (SELECT 1 FROM service_capabilities WHERE service_id = services.id AND capability_id = ?)');
    values.push(capability);
  }
  if (cursor !== null) {
    const filters = conditions.length ? ` AND ${conditions.join(' AND ')}` : '';
    const anchor = await db.prepare(`SELECT name FROM services WHERE id = ?${filters}`).bind(cursor, ...values).first();
    if (!anchor) return null;
    conditions.push('(name, id) > (?, ?)');
    values.push(anchor.name, cursor);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { results } = await db.prepare(`
    SELECT ${machine?machineFields:serviceFields} FROM services ${where} ORDER BY name, id LIMIT ?
  `).bind(...values, limit + 1).all();
  const services = results.slice(0, limit);
  return { services, nextCursor: results.length > limit ? services.at(-1).id : null };
}

export async function getService(db, id, allowedServices=null) {
  const machine=Array.isArray(allowedServices);
  if(machine&&!allowedServices.includes(id))return null;
  const [service, dependencies, health] = await db.batch([
    db.prepare('SELECT '+(machine?machineFields:'*')+' FROM services WHERE id = ?').bind(id),
    db.prepare(`
      SELECT s.id, s.name, s.lifecycle FROM service_dependencies AS d
      JOIN services AS s ON s.id = d.dependency_id
      WHERE d.service_id = ? ${machine?'AND d.dependency_id IN ('+placeholders(allowedServices)+')':''} ORDER BY s.name, s.id
    `).bind(id,...(machine?allowedServices:[])),
    db.prepare(`
      SELECT status, checked_at FROM health_observations
      WHERE service_id = ? ORDER BY checked_at DESC, id DESC LIMIT 1
    `).bind(id)
  ]);
  if (!service.results.length) return null;
  return {
    service: service.results[0],
    dependencies: dependencies.results,
    health: health.results[0] ?? null
  };
}
