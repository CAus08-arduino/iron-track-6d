// Fichas de técnica de la rutina precargada (clave = id del ejercicio)
const g = (setup, steps, mistakes) => ({ setup, steps, mistakes })

export const GUIDES = {
  // ── Día 1 · Empuje pesado ──
  d1e1: g(
    'Banco a 85° (casi vertical). Siéntate con glúteos y espalda pegados al respaldo y los pies firmes en el suelo. Agarre un poco más ancho que los hombros, barra a la altura de la clavícula.',
    ['Aprieta glúteos y abdomen, saca el pecho y respira hondo antes de empujar.',
     'Empuja la barra en línea recta hasta extender los brazos sobre la cabeza, sin bloquear los codos. Aprieta los hombros arriba.',
     'Baja controlado en 2-3 s hasta la clavícula, sin rebotar.'],
    ['Arquear la zona lumbar y despegar la espalda del respaldo.', 'Rebotar la barra abajo o empujar con las piernas para ayudarte.']),
  d1e2: g(
    'Banco a 45°. Espalda y glúteos pegados, omóplatos juntos y hacia abajo, pies planos. Agarre algo más ancho que los hombros, de modo que los antebrazos queden verticales abajo.',
    ['Saca la barra con los brazos rectos sobre el pecho y fija los hombros atrás.',
     'Baja en 2-3 s a la parte alta del pecho (bajo las clavículas) con los codos a unos 45-60° del torso.',
     'Empuja hacia arriba y ligeramente atrás hasta extender, y aprieta el pecho arriba.'],
    ['Abrir los codos a 90° (castiga el hombro).', 'Levantar los glúteos del banco o rebotar la barra en el pecho.']),
  d1e3: g(
    'Banco a 0° (plano). Agarre a la anchura de los hombros (no más estrecho), pies en el suelo, omóplatos juntos y codos cerca del cuerpo.',
    ['Saca la barra y colócala sobre la parte media del pecho con los brazos rectos.',
     'Baja en 2-3 s hasta rozar la parte baja del pecho, con los codos pegados a las costillas.',
     'Empuja extendiendo los codos y aprieta los tríceps arriba, sin bloquear.'],
    ['Agarre demasiado estrecho: fuerza las muñecas.', 'Abrir los codos o arquear la lumbar para subir más peso.']),
  d1e4: g(
    'De pie, pies al ancho de las caderas, rodillas suaves y abdomen firme. Agarre ancho (más que los hombros) y la barra pegada al cuerpo, colgando frente a los muslos.',
    ['Tira de los codos hacia arriba y hacia fuera; la barra sube pegada al torso.',
     'Detente a la altura del pecho, con los codos por encima de las muñecas, y aprieta los hombros un instante.',
     'Baja despacio hasta tener los brazos estirados, sin soltar la tensión.'],
    ['Subir la barra más arriba del pecho si notas pinzamiento en el hombro.', 'Balancear el cuerpo para ayudarte con impulso.']),
  d1e5: g(
    'Banco a 0°. Tumbado, pies en el suelo, barra con agarre a la anchura de los hombros (o algo menos) y los brazos verticales sobre los hombros.',
    ['Con los brazos verticales, flexiona solo los codos para bajar la barra hacia la frente o justo por detrás de la cabeza.',
     'Llega a unos 90° de codo, notando el estiramiento del tríceps.',
     'Extiende los codos para volver arriba y aprieta el tríceps, manteniendo los brazos quietos.'],
    ['Abrir los codos o mover los hombros: se convierte en un press.', 'Dejar caer la barra sin control (cuidado con la cabeza).']),

  // ── Día 2 · Tirón pesado ──
  d2e6: g(
    'De pie, pies al ancho de las caderas, rodillas semiflexionadas y torso inclinado unos 45° con la espalda neutra. Agarre pronado a la anchura de los hombros; la barra cuelga frente a las rodillas.',
    ['Aprieta el abdomen y fija la espalda neutra, mirando al suelo unos palmos por delante.',
     'Tira de la barra hacia el ombligo llevando los codos atrás y juntando los omóplatos; aprieta 1 s arriba.',
     'Baja controlado hasta estirar los brazos, sin mover el torso.'],
    ['Redondear la espalda.', 'Incorporar el torso con impulso para subir más peso.']),
  d2e7: g(
    'Boca abajo con el pecho apoyado en el banco a 40°, barra en el suelo. Agarre a la anchura de los hombros, cuello neutro y pies firmes.',
    ['Estira los brazos agarrando la barra, con los hombros alejados de las orejas.',
     'Tira de la barra hacia la parte baja del pecho llevando los codos hacia atrás y apretando los omóplatos.',
     'Baja despacio en 2-3 s hasta estirar los dorsales.'],
    ['Despegar el pecho del banco para coger impulso.', 'Encoger los hombros hacia las orejas al tirar.']),
  d2e8: g(
    'De pie con agarre a la anchura de los hombros, brazos extendidos, barra frente a los muslos, mirada al frente y pecho alto.',
    ['Sube los hombros en vertical hacia las orejas, con los brazos rectos.',
     'Mantén 1 s arriba apretando los trapecios.',
     'Baja lento hasta estirar del todo, sin soltar la barra de golpe.'],
    ['Hacer círculos con los hombros.', 'Flexionar los codos y tirar con los bíceps.']),
  d2e9: g(
    'De pie, pies al ancho de las caderas, agarre supino a la anchura de los hombros, codos pegados a los costados y espalda recta.',
    ['Sube la barra flexionando solo los codos, que se quedan fijos junto a las costillas.',
     'Arriba, aprieta los bíceps 1 s sin adelantar los codos.',
     'Baja en unos 3 s hasta extender casi por completo.'],
    ['Balancear el torso hacia atrás para subir la barra.', 'Adelantar los codos o no completar el recorrido.']),
  d2e10: g(
    'Boca abajo con el pecho apoyado en el respaldo del banco a 45°. Los brazos cuelgan verticales hacia el suelo, agarre supino a la anchura de los hombros.',
    ['Parte con los brazos casi extendidos, sintiendo el estiramiento del bíceps.',
     'Sube la barra flexionando los codos sin moverlos, hasta contraer fuerte el bíceps.',
     'Baja controlado en 3 s hasta casi extender.'],
    ['Despegar el pecho del banco o adelantar los codos.', 'Soltar la bajada de golpe.']),

  // ── Día 3 · Abdomen + metabólico ──
  d3e11: g(
    'Tumbado en el banco declinado, agarrando con las manos el extremo alto sobre la cabeza. Lumbar pegada al banco y piernas extendidas, juntas.',
    ['Aprieta el abdomen y pega la lumbar al banco antes de empezar.',
     'Sube las piernas juntas (rodillas suaves) hasta unos 90° y al final eleva un poco la pelvis.',
     'Baja lento sin tocar el final y sin perder la tensión del abdomen.'],
    ['Balancear las piernas con impulso.', 'Despegar la lumbar del banco al bajar.']),
  d3e12: g(
    'Tumbado en el banco declinado con los pies asegurados y las rodillas flexionadas. Sujeta el disco contra el pecho (o con los brazos cruzados si es pesado).',
    ['Exhala y enrolla el torso subiendo hombros y costillas hacia la pelvis.',
     'Aprieta el abdomen 1 s arriba, sin subir más allá de la contracción.',
     'Baja controlado, manteniendo la tensión y sin dejarte caer.'],
    ['Tirar del cuello con las manos.', 'Subir todo el torso con las caderas en lugar de enrollar.']),
  d3e13: g(
    'Boca abajo en el suelo, apoyado en los antebrazos con los codos justo bajo los hombros. Cuerpo en línea recta de cabeza a talones, pies juntos.',
    ['Aprieta con fuerza glúteos, cuádriceps y puños; lleva la pelvis ligeramente hacia atrás.',
     'Contrae el abdomen como si esperases un golpe y respira corto y controlado.',
     'Aguanta los 40 s manteniendo toda esa tensión; para si la postura se rompe.'],
    ['Dejar caer la cadera y cargar la lumbar.', 'Subir la cadera para descansar el abdomen.']),
  d3e14: g(
    'Boca abajo con el pecho apoyado en el banco a 30°. Peso ligero en cada mano (discos o mancuernas), brazos colgando, codos ligeramente flexionados y cuello neutro.',
    ['Abre los brazos hacia los lados, como si fueras a abrazar un árbol grande.',
     'Sube hasta la altura de los hombros y aprieta los omóplatos 1 s.',
     'Baja en 3 s sin balancear.'],
    ['Usar demasiado peso y balancearte.', 'Subir los hombros hacia las orejas.']),
  d3e15: g(
    'Sentado en el banco, antebrazos apoyados sobre los muslos con las muñecas fuera del borde y las palmas hacia arriba. Agarre a la anchura de los hombros.',
    ['Deja que la barra ruede hasta las yemas de los dedos para estirar bien el antebrazo.',
     'Cierra la mano y flexiona las muñecas hacia arriba al máximo, apretando el antebrazo.',
     'Baja lento en 2-3 s hasta el estiramiento completo.'],
    ['Levantar los antebrazos del apoyo.', 'Usar demasiado peso con recorrido corto.']),
  d3e16: g(
    'De pie con la barra en el suelo, agarre pronado a la anchura de los hombros. No sueltes la barra durante toda la ronda: 6 repeticiones de cada movimiento seguidas.',
    ['6 de peso muerto rumano con la espalda neutra y 6 de remo inclinado.',
     'Sube la barra a los hombros en una cargada y haz 6 de press militar.',
     'Termina con 6 sentadillas frontales y baja la barra al suelo: eso es 1 ronda.'],
    ['Usar un peso que solo aguanta el movimiento más fuerte (manda el más débil).', 'Redondear la espalda cuando llega el cansancio.']),

  // ── Día 4 · Empuje de congestión ──
  d4e17: g(
    'Banco a 80°, espalda bien apoyada y pies firmes. Peso ligero. Frontal: agarre a la anchura de los hombros. Tras nuca: agarre más ancho, solo si tus hombros lo permiten sin dolor.',
    ['Sitúa la barra sobre la clavícula (frontal) o a la altura de las orejas (tras nuca).',
     'Empuja hacia arriba sin bloquear los codos y aprieta los hombros.',
     'Baja controlado y vuelve a empezar, buscando 12-15 repeticiones limpias.'],
    ['Hacerlo tras nuca con poca movilidad: elige frontal.', 'Arquear la lumbar o adelantar la cabeza.']),
  d4e18: g(
    'Banco declinado con los pies bien asegurados y la espalda apoyada. Agarre un poco más ancho que los hombros y omóplatos juntos.',
    ['Saca la barra con los brazos rectos sobre la parte baja del pecho.',
     'Baja en 2-3 s hasta rozar la parte baja del pecho.',
     'Empuja hasta extender y aprieta el pecho arriba.'],
    ['Cargar más de lo que controlas: en declinado cuesta soltar la barra.', 'Rebotar en el pecho o levantar la cadera.']),
  d4e19: g(
    'Manos en el borde de un banco, detrás de ti, dedos hacia delante. Pies elevados sobre otro banco o superficie, brazos extendidos y hombros lejos de las orejas.',
    ['Flexiona los codos hacia atrás bajando la cadera cerca del banco.',
     'Baja hasta unos 90° de codo, sin dejar que los hombros se vayan hacia delante.',
     'Empuja con los tríceps hasta extender y repite hasta el fallo técnico.'],
    ['Bajar demasiado: estresa el hombro.', 'Separar la cadera del banco o abrir los codos.']),
  d4e20: g(
    'Banco a 45°, espalda apoyada y pies firmes. Agarre a la anchura de los hombros (o algo menos), brazos extendidos y ligeramente inclinados hacia atrás.',
    ['Mantén los codos apuntando al frente y fijos; solo se mueven los antebrazos.',
     'Baja la barra hacia la frente o justo detrás de la cabeza, con el tríceps estirado.',
     'Extiende los codos para subir y aprieta el tríceps arriba.'],
    ['Abrir los codos hacia los lados.', 'Mover los hombros y convertirlo en un press.']),
  d4e21: g(
    'De pie, pies al ancho de las caderas, rodillas suaves y abdomen firme. Agarre pronado a la anchura de los hombros, barra frente a los muslos.',
    ['Sube la barra con los brazos casi rectos y los codos ligeramente flexionados.',
     'Llega a la altura de los hombros y aprieta el deltoides.',
     'Baja lento, en unos 3 s, sin balancear.'],
    ['Balancear la espalda o la cadera para subir.', 'Subir por encima de los hombros.']),

  // ── Día 5 · Tirón de congestión ──
  d5e22: g(
    'De pie, torso inclinado unos 45° con la espalda neutra, rodillas flexionadas. Agarre supino (palmas arriba) a la anchura de los hombros.',
    ['Fija la espalda y deja que la barra cuelgue con los brazos estirados.',
     'Tira de la barra hacia la parte baja del abdomen con los codos pegados; aprieta dorsales y bíceps.',
     'Baja controlado sin cambiar la inclinación del torso.'],
    ['Redondear la espalda.', 'Incorporar el torso para tirar.']),
  d5e23: g(
    'Tumbado en el banco plano con la cabeza en el borde y los pies en el suelo, caderas bajas. Agarre cerrado a la barra (o el disco sujeto con ambas manos), brazos sobre el pecho.',
    ['Con los codos casi rectos, baja el peso por detrás de la cabeza hasta estirar los dorsales.',
     'No pases del punto donde sientes estiramiento sin molestia en los hombros.',
     'Vuelve llevando el peso sobre el pecho, tirando con los dorsales, y controla.'],
    ['Flexionar demasiado los codos: se convierte en un press.', 'Arquear la lumbar al bajar.']),
  d5e24: g(
    'Boca abajo con el pecho apoyado en el banco a 30°. Agarre pronado ancho (más que los hombros), barra colgando. Cuello neutro.',
    ['Tira de la barra hacia la parte alta del pecho/cuello con los codos abiertos.',
     'Arriba, aprieta deltoides posteriores y omóplatos 1 s.',
     'Baja lento hasta estirar los brazos.'],
    ['Usar demasiado peso y subir los hombros.', 'Despegar el pecho del banco.']),
  d5e25: g(
    'De pie, pies al ancho de las caderas, agarre supino más ancho que los hombros, espalda recta y codos junto al cuerpo.',
    ['Sube la barra flexionando los codos, con las muñecas firmes y rectas.',
     'Arriba, aprieta los bíceps 1 s.',
     'Baja en unos 3 s hasta extender casi por completo.'],
    ['Balancear el torso.', 'Doblar las muñecas hacia atrás.']),
  d5e26: g(
    'De pie, agarre prono (palmas hacia abajo) a la anchura de los hombros, codos pegados a los costados y espalda recta. Usa menos peso que en el curl normal.',
    ['Sube la barra flexionando los codos, con las muñecas firmes (sin dejar que caigan).',
     'Arriba, aprieta antebrazos y la parte externa del brazo.',
     'Baja controlado en 3 s.'],
    ['Dejar caer las muñecas.', 'Usar impulso del torso o demasiado peso.']),

  // ── Día 6 · Abdomen explosivo + brazos ──
  d6e27: g(
    'De pie, agarre supino a la anchura de los hombros, barra pegada al cuerpo, espalda recta y pies al ancho de las caderas.',
    ['Sube la barra arrastrándola por el torso, llevando los codos hacia atrás.',
     'Arriba, aprieta el bíceps con la barra a la altura del pecho.',
     'Baja arrastrándola de nuevo pegada al cuerpo, en unos 3 s.'],
    ['Separar la barra del cuerpo: se convierte en un curl normal.', 'Balancear el torso.']),
  d6e28: g(
    'Banco a 30°, espalda pegada y pies firmes. Agarre a la anchura de los hombros, omóplatos juntos y codos cerca del cuerpo.',
    ['Saca la barra y colócala sobre la parte alta del pecho.',
     'Baja en 2-3 s con los codos pegados a los costados.',
     'Empuja extendiendo los codos y aprieta los tríceps arriba.'],
    ['Abrir los codos.', 'Agarre demasiado estrecho: castiga las muñecas.']),
  d6e29: g(
    'Tumbado boca arriba junto al borde del banco (o en el suelo), manos bajo los glúteos o agarrando el banco. Lumbar pegada y piernas extendidas hacia arriba.',
    ['Con el abdomen contraído, baja una pierna sin que la lumbar se despegue.',
     'Cruza y alterna las piernas arriba y abajo con recorridos cortos y controlados.',
     'Mantén el ritmo durante los 30 s, respirando sin soltar el abdomen.'],
    ['Arquear la lumbar al bajar las piernas.', 'Moverte con impulso en lugar de control abdominal.']),
  d6e30: g(
    'Sentado en el banco declinado con el torso inclinado unos 45° hacia atrás, pies asegurados y el disco sujeto con ambas manos frente al pecho.',
    ['Mantén la espalda recta y gira el torso hacia un lado llevando el disco junto a la cadera.',
     'Vuelve al centro y gira al lado contrario: eso cuenta como 1 repetición.',
     'Exhala al girar y mueve el torso completo, no solo los brazos.'],
    ['Mover solo los brazos sin girar el torso.', 'Redondear la espalda.']),
  d6e31: g(
    'Tumbado boca arriba en el suelo, brazos extendidos sobre la cabeza y piernas juntas y rectas.',
    ['Sube a la vez piernas y torso formando una V.',
     'Arriba, intenta tocar las tibias o los pies y aprieta el abdomen.',
     'Baja lento sin apoyar del todo y repite.'],
    ['Usar el impulso de los brazos.', 'Doblar las rodillas o tirar del cuello.']),
  d6e32: g(
    'Manos en el suelo algo más anchas que los hombros, pies elevados sobre el banco. Cuerpo en línea recta, abdomen y glúteos apretados.',
    ['Baja el pecho hacia el suelo con los codos a unos 45° del cuerpo.',
     'Llega a casi tocar el suelo con el pecho, sin hundir la cadera.',
     'Empuja hasta extender los brazos y repite hasta el fallo técnico.'],
    ['Hundir la cadera.', 'Abrir los codos a 90° o no bajar lo suficiente.']),
}
