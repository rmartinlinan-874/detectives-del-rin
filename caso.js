// "El caso H.": la historia de fondo. Todo lo que dice H. es inventado; los datos
// históricos y las leyendas de verdad están en data.js.
//
// Cada lugar guarda un mensaje cifrado (César) y una letra. Se abre al hacer un reto allí.
// Ellas deducen la clave con la pista y descifran a mano la palabra marcada ("busca", sin tildes).
// "clave" es cuántas letras se ha desplazado el mensaje; "pista" ayuda a deducirla.
window.CASO = {
  palabra: "DOMSTADT",
  intro: "Alguien firma como H. y sabe que venís a Colonia. Ha dejado un mensaje cifrado en cada lugar. Haced un reto allí, el que queráis, y el mensaje será vuestro.",
  mensajes: {
    dom: { letra: "D", clave: 3, busca: "TRABAJO", pista: "Tantas como coronas hay en el escudo de Colonia.",
      texto: "TRABAJO DE NOCHE. VI LA GRÚA OLVIDADA EN LO ALTO DE LA TORRE DURANTE CUATRO SIGLOS. A MÍ NO ME VIO NADIE." },
    puente: { letra: "O", clave: 4, busca: "CANDADO", pista: "Tantas como jinetes de bronce vigilan el puente.",
      texto: "AQUÍ TODO EL MUNDO DEJA SU NOMBRE EN UN CANDADO. YO NUNCA HE DEJADO EL MÍO." },
    altstadt: { letra: "M", clave: 11, busca: "GUISANTES", pista: "Tantas como llamas negras tiene el escudo de Colonia.",
      texto: "UNA NOCHE ALGUIEN TIRÓ GUISANTES POR LA ESCALERA. TODOS SE MARCHARON. YO ME ESCONDÍ." },
    heinzels: { letra: "S", clave: 12, busca: "NINGUNO", pista: "La hora a la que empieza el año nuevo.",
      texto: "DICEN QUE YA NO QUEDA NINGUNO. LUEGO VENDEN NUESTRA CARA EN CADA PUESTO." },
    rin: { letra: "T", clave: 6, busca: "HISTORIAS", pista: "Tantas como países toca el Rin.",
      texto: "EL RÍO SE LLEVA LOS BARCOS Y TRAE LAS HISTORIAS. YO SIEMPRE ME QUEDO EN ESTA ORILLA." },
    puerto: { letra: "A", clave: 8, busca: "SACOS", pista: "Tantas como letras tiene KRANHAUS, el nombre de las casas grúa.",
      texto: "ANTES AQUÍ SE DESCARGABAN SACOS TODA LA NOCHE. NADIE CONTABA CUÁNTOS LLEVABA YO." },
    "4711": { letra: "D", clave: 13, busca: "FAMOSO", pista: "Sumad las cifras del número de la casa.",
      texto: "UN NÚMERO EN UNA PUERTA ACABÓ SIENDO MÁS FAMOSO QUE UN REY. YO SOLO TENGO UNA LETRA." },
    romanos: { letra: "T", clave: 9, busca: "CAPAS", pista: "Sumad VII y II, como harían los romanos.",
      texto: "LAS CIUDADES CRECEN POR CAPAS. BAJO VUESTROS PIES HAY OTRA COLONIA. YO LAS CONOZCO TODAS." }
  },
  final: "Domstadt. La ciudad de la catedral. Así la llaman los que viven aquí, y ahora vosotras también.\n\nMe habéis encontrado. La H es de Heinzelmännchen. Cuando los demás se fueron, yo me quedé a terminar el trabajo. Sigo aquí: arreglo lo que nadie ve y me voy antes de que amanezca.\n\nGuardadme el secreto. Y no tiréis guisantes.\n\nH.",
  // Broma a mitad del caso: al conseguir "letras" letras salta una alarma y las dos pasan a usar
  // su nombre en clave en toda la app. La confesión aparece al resolver el caso.
  operacion: {
    letras: 3, titulo: "Operación Monito y Pollito",
    alarma: "Toda Colonia busca a dos detectives llamadas Irene y Julia.\n\nDesde ahora, esas dos no existen.\n\nH.",
    nombres: "Os he buscado los nombres más temibles que he encontrado: Detective Monito y Detective Pollito.\n\nNadie sospechará jamás de un mono y un pollo.\n\nH.",
    irene: { clave: "Monito", disfraz: "mono", aleman: "Äffchen", especialidad: "trepar a sitios altos y negarlo todo.", frase: "Ich bin nur ein Äffchen.", traduccion: "Solo soy un monito." },
    julia: { clave: "Pollito", disfraz: "pollo", aleman: "Küken", especialidad: "decir pío y desaparecer.", frase: "Ich bin nur ein Küken.", traduccion: "Solo soy un pollito." },
    mision: { id: "op-camuflaje", t: "foto", c: 2, foto: true, titulo: "Misión de camuflaje",
      texto: "Haceos una foto en plena calle pasando inadvertidas. Vale esconderse, disfrazarse o disimular fatal.",
      partes: [{ nivel: "Las dos", q: "Si os interrogan, solo podéis responder en alemán. Aprendeos vuestra frase y decídsela al organizador sin mirar y sin reíros.", pista: "Pulsad el altavoz y repetid. La ch de Äffchen suena suave, casi como una j susurrada." }],
      palabras: ["Ich bin nur ein Äffchen.", "Ich bin nur ein Küken."],
      historia: "En alemán, la terminación -chen hace pequeñas las cosas: Affe es mono y Äffchen, monito. También está en Heinzelmännchen y en Mädchen, que significa chica." },
    confesion: "P. D. Nadie os buscaba. Es que me hacía gracia.\n\nLos nombres os los dejo puestos. Os quedan mejor.\n\nH."
  },
  // Señales con fecha: aparecen ese día y ya no desaparecen. No dan monedas ni caducan.
  senales: [
    { desde: "2026-12-29T09:00", cuando: "29 dic", titulo: "Señal 1", texto: "Ya estáis cerca. Regla número uno de esta ciudad: todos miran la catedral. Mirad también lo que tiene enfrente." },
    { desde: "2026-12-30T09:00", cuando: "30 dic", titulo: "Señal 2", texto: "Hoy buscad algo que esté pegado, pintado o escrito en una pared y que no salga en ninguna guía. Hacedle una foto. Alguien quiso que lo vierais." },
    { desde: "2026-12-31T18:00", cuando: "31 dic, 18:00", titulo: "Señal 3", texto: "Esta noche trabajo, como siempre. Antes de las doce, decíos la una a la otra lo mejor de vuestro año. Solo una frase. Eso no lo apuntéis aquí." },
    { desde: "2027-01-01T10:00", cuando: "1 ene, 10:00", titulo: "Señal 4", texto: "2027. La ciudad está medio dormida y las calles son vuestras. Abrid las predicciones secretas y ved quién conocía Colonia antes de llegar." }
  ],
  // Código de la caja fuerte. Irene ve la mitad de arriba de cada cifra de reloj digital y Julia
  // la de abajo. Con 5, 6, 8 y 9 ninguna de las dos puede saber la cifra sin la otra mitad.
  caja: "8596"
};
