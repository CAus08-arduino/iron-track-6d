let n = 0
const ex = (dayId, name, bench, sets, reps, rest) => ({
  id: `${dayId}e${++n}`, name, bench, sets, reps, rest,
})

const D = (id, weekday, title, list) => {
  const exs = list.map((a) => ex(id, ...a))
  return { id, weekday, title, exercises: exs }
}

export const DEFAULT_ROUTINE = [
  D('d1', 'Lunes', 'Empuje Pesado', [
    ['Press militar sentado con barra', 'Banco 85°', 4, '6-8', 60],
    ['Press inclinado con barra', 'Banco 45°', 4, '8-10', 60],
    ['Press cerrado con barra', 'Banco 0°', 4, '8-10', 60],
    ['Remo al mentón con barra agarre ancho', 'De pie', 3, '12', 60],
    ['Rompecráneos con barra', 'Banco 0°', 3, '10-12', 60],
  ]),
  D('d2', 'Martes', 'Tirón Pesado', [
    ['Remo con barra inclinado', 'De pie', 4, '6-8', 60],
    ['Remo apoyado en banco Chest-Supported', 'Banco 40°', 4, '10', 60],
    ['Encogimientos con barra', 'De pie', 3, '12-15', 60],
    ['Curl de bíceps con barra de pie', 'De pie', 4, '8-10', 60],
    ['Curl Spider con barra', 'Banco 45°', 3, '12', 60],
  ]),
  D('d3', 'Miércoles', 'Abdomen + Metabólico y Postura', [
    ['Elevaciones de piernas en banco declinado', 'Banco declinado', 4, '15', 45],
    ['Crunch con disco en banco declinado', 'Banco declinado', 4, '15-20', 45],
    ['Plancha RKC en suelo', 'Suelo', 4, '40 seg', 45],
    ['Pájaros / Elevaciones posteriores', 'Banco 30°', 3, '15', 45],
    ['Curl de muñeca con barra', 'En banco', 3, '15-20', 45],
    ['Complejo con barra (Barbell Complex: 6 reps seguidas sin soltar)', 'De pie', 5, '1 ciclo', 60],
  ]),
  D('d4', 'Jueves', 'Empuje de Congestión', [
    ['Press frontal o tras nuca ligero con barra', 'Banco 80°', 4, '12-15', 45],
    ['Press en banco declinado con barra', 'Banco declinado', 3, '10-12', 45],
    ['Fondos en banco con pies elevados', 'Banco', 4, 'Al fallo', 45],
    ['Press francés inclinado con barra', 'Banco 45°', 4, '12-15', 45],
    ['Elevaciones frontales con barra', 'De pie', 3, '12', 45],
  ]),
  D('d5', 'Viernes', 'Tirón de Congestión', [
    ['Remo con barra agarre supino', 'De pie', 4, '10-12', 45],
    ['Pullover con barra o disco', 'Banco 0°', 4, '12-15', 45],
    ['Remo al cuello apoyado en banco', 'Banco 30°', 3, '15', 45],
    ['Curl de bíceps agarre ancho con barra', 'De pie', 3, '12', 45],
    ['Curl de bíceps agarre prono invertido', 'De pie', 3, '12-15', 45],
  ]),
  D('d6', 'Sábado', 'Abdomen Explosivo + Brazos', [
    ['Curl de bíceps arrastrado Drag Curl con barra', 'De pie', 4, '12', 45],
    ['Press cerrado con barra', 'Banco 30°', 4, '12', 45],
    ['Tijeras verticales en borde de banco', 'Borde de banco', 4, '30 seg', 45],
    ['Giros rusos con disco', 'Banco declinado', 4, '20', 45],
    ['Abdominales en V (V-Ups)', 'Suelo', 4, '12-15', 45],
    ['Flexiones con pies elevados en banco', 'Banco', 3, 'Al fallo', 45],
  ]),
]

export const TECHNIQUES = ['Normal', 'Bajada lenta 4s', 'Pausa 2s', 'Calentamiento']

export const BAR_OPTIONS = [
  { kg: 0, label: 'Sin barra', sub: '0 kg' },
  { kg: 8, label: 'Barra Z / Ligera', sub: '8 kg' },
  { kg: 10, label: 'Barra recta casa', sub: '10 kg' },
  { kg: 20, label: 'Olímpica', sub: '20 kg' },
]

export const DEFAULT_SETTINGS = {
  barKg: 20,
  weekMin: 4,
  keepAwake: true,
  notifyRest: false,
  voice: true,
  voiceClips: true,
  voiceName: '',
  voiceRate: 1,
  voicePitch: 1,
  lastBackup: null,
  backupSnooze: null,
  deloadDismiss: null,
}
