const LABELS = {
  tarjous: 'Tarjous',
  tilattu: 'Tilattu',
  kaynnissa: 'Käynnissä',
  valmis: 'Valmis',
  luonnos: 'Luonnos',
  lahetetty: 'Lähetetty',
  hyvaksytty: 'Hyväksytty',
  hylatty: 'Hylätty',
}

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      {LABELS[status] || status}
    </span>
  )
}
