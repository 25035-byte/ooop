import { useState } from 'react'
import { useData } from '../../context/DataContext'
import { ROOM_TYPES } from '../../data/mockData'
import { lireSalles } from '../../utils/importRooms'
import { useToast } from './Toast'

export default function ImportRooms() {
  const { rooms, save, canEdit } = useData()
  const toast = useToast()
  const [erreurs, setErreurs] = useState([])

  async function choisir(event) {
    const input = event.target
    const fichier = input.files[0]
    if (!fichier) return
    const resultat = lireSalles(await fichier.text(), rooms, ROOM_TYPES)
    setErreurs(resultat.erreurs)
    const { aAjouter, aModifier } = resultat
    const total = aAjouter.length + aModifier.length
    if (total && window.confirm(`Ajouter ${aAjouter.length} et modifier ${aModifier.length} salle(s) ?`)) {
      ;[...aAjouter, ...aModifier].forEach((salle) => save('rooms', salle))
      toast(`${total} salle(s) importée(s)`)
    }
    input.value = ''
  }

  if (!canEdit) return null
  return (
    <div>
      <label className="btn-outline cursor-pointer">
        Importer (CSV)
        <input type="file" accept=".csv" className="hidden" onChange={choisir} />
      </label>
      {erreurs.map((e) => <p key={e} className="text-sm text-danger">{e}</p>)}
    </div>
  )
}