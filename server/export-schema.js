import { writeFileSync } from 'node:fs'
import { TABLES } from './schema.js'

writeFileSync(new URL('../database/schema.sql', import.meta.url), `-- Tables MySQL d'OptiPlan (généré par « npm run db:schema »).\n-- L'application les crée elle-même au premier accès.\n\n${TABLES.join(';\n\n')};\n`)
