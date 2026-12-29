// API en local : `npm run api`, avec DATABASE_URL dans l'environnement ou dans un fichier .env
import { createServer } from 'node:http'
import { handle } from './app.js'

const port = Number(process.env.API_PORT) || 3001
createServer(handle).listen(port, () => console.log(`API OptiPlan : http://localhost:${port}/api/health`))
