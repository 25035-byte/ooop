// Format attendu : nom;type;capacite;batiment (1re ligne = titres)
export function lireSalles(texte, sallesExistantes, types) {
  const lignes = texte.replace(/^\uFEFF/, '').split(/\r?\n/)
  const aAjouter = [], aModifier = [], erreurs = []
  const vus = new Set()

  lignes.slice(1).forEach((ligne, i) => {
    if (!ligne.trim()) return
    const [nom = '', type = '', capacite = '', batiment = ''] = ligne.split(';').map((v) => v.trim())
    const erreur = (message) => erreurs.push(`Ligne ${i + 2} : ${message}`)

    // 1. Vérifier la ligne
    if (!nom) return erreur('le nom est obligatoire')
    const cle = nom.toLowerCase()
    if (vus.has(cle)) return erreur(`${nom} est répétée dans le fichier`)
    vus.add(cle)
    const places = Number(capacite)
    if (capacite && !(Number.isInteger(places) && places >= 1 && places <= 1000))
      return erreur('la capacité doit être un nombre entre 1 et 1000')
    if (type && !types.includes(type)) return erreur(`type inconnu : ${type}`)

    // 2. Salle existante ou nouvelle ?
    const ancienne = sallesExistantes.find((s) => s.name.toLowerCase() === cle)
    if (!ancienne && !type) return erreur('le type est obligatoire')

    // On ne garde que les cases remplies, pour ne rien effacer
    const valeurs = { name: nom }
    if (type) valeurs.type = type
    if (capacite) valeurs.capacity = places
    if (batiment) valeurs.building = batiment

    if (ancienne) aModifier.push({ ...ancienne, ...valeurs })
    else aAjouter.push({ building: '', capacity: null, status: 'Disponible', equipment: [], unavailable: [], ...valeurs })
  })

  return { aAjouter, aModifier, erreurs }
}