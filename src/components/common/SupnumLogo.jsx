import symbol from '../../assets/logo-supnum-symbole.png'
import symbolDark from '../../assets/logo-supnum-symbole-sombre.png'
import full from '../../assets/logo-supnum.png'
import fullDark from '../../assets/logo-supnum-sombre.png'

/** Logo SupNum ; la version claire du dessin remplace l'original en mode sombre. */
export default function SupnumLogo({ small, size, className = '' }) {
  const alt = small ? 'SupNum' : 'SupNum, Institut Supérieur du Numérique'
  return <>
    <img src={small ? symbol : full} alt={alt} width={size} height={size} className={`dark:hidden ${className}`} />
    <img src={small ? symbolDark : fullDark} alt={alt} width={size} height={size} className={`hidden dark:block ${className}`} />
  </>
}
