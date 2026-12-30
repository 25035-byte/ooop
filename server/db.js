import mysql from 'mysql2/promise'
import { SPECIALTIES } from '../src/data/specialties.js'
import { TABLES } from './schema.js'

const env = process.env
/** DATABASE_URL (mysql://…), ou MYSQL_* / TIDB_* : HOST, PORT, USER, PASSWORD, DATABASE. */
const settings = () => {
  if (env.DATABASE_URL?.startsWith('mysql')) {
    const u = new URL(env.DATABASE_URL)
    return { host: u.hostname, port: Number(u.port) || 3306, user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.slice(1) }
  }
  const p = env.MYSQL_HOST ? 'MYSQL' : env.TIDB_HOST ? 'TIDB' : null
  return p && { host: env[`${p}_HOST`], port: Number(env[`${p}_PORT`]) || 3306, user: env[`${p}_USER`], password: env[`${p}_PASSWORD`], database: env[`${p}_DATABASE`] }
}
export const isConfigured = () => !!settings()

let pool, ready
export async function db() {
  if (!pool) {
    const s = settings(), local = ['localhost', '127.0.0.1'].includes(s.host)
    pool = mysql.createPool({ ...s, charset: 'utf8mb4', dateStrings: true, decimalNumbers: true, connectionLimit: 4, connectTimeout: 8000, ...(local ? { allowPublicKeyRetrieval: true } : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }) })
  }
  ready ??= (async () => {
    for (const sql of TABLES) await pool.query(sql)
    // Base créée avant l'inscription en ligne : ajout de la colonne manquante
    const [found] = await pool.query("SHOW COLUMNS FROM utilisateurs LIKE 'en_attente'")
    if (!found.length) await pool.query('ALTER TABLE utilisateurs ADD COLUMN en_attente BOOLEAN NOT NULL DEFAULT FALSE').catch((e) => { if (e.code !== 'ER_DUP_FIELDNAME') throw e })
    await pool.query('INSERT INTO specialites (code, nom) VALUES ? ON DUPLICATE KEY UPDATE nom = VALUES(nom)', [SPECIALTIES.map((s) => [s.code, s.name])])
  })().catch((e) => { ready = null; throw e })
  await ready
  return pool
}
export async function transaction(run) {
  const c = await (await db()).getConnection()
  try { await c.beginTransaction(); const r = await run(c); await c.commit(); return r } catch (e) { await c.rollback(); throw e } finally { c.release() }
}
