// Contenido de la gymkana "Las Detectives del Rin".
// Para cambiar un reto basta con editar este archivo. Los "id" no se deben cambiar
// (el progreso guardado se apoya en ellos).
//
// Tipos: obs (Observación), foto, acertijo, aleman, duo, leyenda, comida
// Cada reto: id, t (tipo), c (monedas), titulo, texto, partes[{nivel, q, a, pista}],
// duo {irene, julia} (cada móvil ve solo su mitad), historia (se desbloquea al completar),
// foto (true si el reto pide foto), opcional, dentro, donde (punto de inicio).

window.GYM = {
  equipo: "Las Detectives del Rin",
  umbral: 50,
  hitos: {
    15: { titulo: "¡15 monedas!", texto: "Ya sois detectives de verdad. Dato extra: en Colonia viven más de un millón de personas y es la cuarta ciudad más grande de Alemania. ¡Seguid así!" },
    30: { titulo: "¡30 monedas!", texto: "¡Más de la mitad del camino! Dato extra: en el dialecto de Colonia, el \"Kölsch\", la ciudad se llama \"Kölle\". Por eso en carnaval se grita \"Kölle Alaaf!\"." },
    40: { titulo: "¡40 monedas!", texto: "¡La caja fuerte está casi a tiro! Solo faltan 10 monedas. Dato extra: a la catedral entran unos 6 millones de personas al año, más de 16.000 al día." }
  },
  tipos: {
    obs: { nombre: "Observación", color: "#2f6fb0" },
    foto: { nombre: "Foto", color: "#c2410c" },
    acertijo: { nombre: "Acertijo", color: "#7c3aed" },
    aleman: { nombre: "Alemán", color: "#b91c1c" },
    duo: { nombre: "Dúo", color: "#0f766e" },
    leyenda: { nombre: "Leyenda", color: "#a16207" },
    comida: { nombre: "Comida", color: "#be185d" }
  },

  hotel: { nombre: "Hotel", lat: 50.92676, lng: 6.96362 },

  lugares: [
    {
      id: "dom", n: 1, nombre: "La Catedral y su plaza", aleman: "Kölner Dom / Domplatte",
      puntos: [[50.94130, 6.95828]],
      llegada: "Tardaron 632 años en terminarla. Durante unos 400 años una grúa de madera se quedó olvidada en lo alto de la torre sur, y la gente la dibujaba como parte del paisaje. Cuando por fin se acabó, en 1880, fue el edificio más alto del mundo durante unos 4 años.",
      aviso: "Entrar a la catedral cuesta 12 € los adultos. La nave norte (zona de oración, lado de la estación) es gratis. 29-31 dic: 10:00-17:45. 1 ene: aprox. 13:30-16:30.",
      retos: [
        { id: "dom-obra", t: "acertijo", c: 2, titulo: "La obra más lenta del mundo",
          partes: [
            { nivel: "Exploradora", q: "Empezaron en 1248 y acabaron en 1880. ¿Cuántos años tardaron?", a: "632 años.", pista: "Resta el año del principio al del final." },
            { nivel: "Experta", q: "Si una generación son 25 años, ¿cuántas generaciones de familias trabajaron en ella?", a: "Unas 25 generaciones (632 ÷ 25 ≈ 25).", pista: "Divide los años que tardaron entre 25." }
          ],
          historia: "En realidad estuvo parada casi 300 años, desde 1560 hasta 1842, por falta de dinero. Al terminarla usaron los planos originales de la Edad Media, que se habían perdido y aparecieron por casualidad: uno de ellos lo encontraron en un desván de Darmstadt." },
        { id: "dom-cabe", t: "foto", c: 1, foto: true, titulo: "Cabe entera",
          texto: "Una foto en la plaza con las dos torres enteras dentro (miden 157 metros).",
          partes: [{ nivel: "Las dos", q: "¿Lo conseguís sin cortar las torres?", pista: "Agachaos o tumbaos en el suelo y apuntad hacia arriba." }],
          historia: "Las dos torres miden 157 metros, como un edificio de 50 pisos. Hasta que se construyó el Monumento a Washington en 1884, nadie había levantado nada más alto." },
        { id: "dom-flor", t: "obs", c: 1, foto: true, titulo: "La flor gigante", donde: "En la plaza, junto a la fachada principal.",
          texto: "En la plaza hay una copia a tamaño real de la \"flor de piedra\" que corona cada torre. Encontradla y haced una foto de Julia a su lado.",
          partes: [{ nivel: "Las dos", q: "¿Cuánto creéis que mide? Calculadlo con Julia como regla.", a: "Casi 10 metros.", pista: "Está en el suelo de la plaza, cerca de la entrada principal." }],
          historia: "Desde abajo parecen adornos pequeños, pero miden casi 10 metros. En alemán se llama \"Kreuzblume\", flor en cruz, porque sus hojas forman una cruz vista desde arriba." },
        { id: "dom-diablo", t: "leyenda", c: 1, titulo: "La apuesta con el diablo",
          texto: "La leyenda dice que el arquitecto, el maestro Gerhard, apostó con el diablo: el diablo construiría un canal de agua desde la ciudad de Tréveris hasta Colonia antes de que se acabara la catedral. El diablo ganó y el arquitecto cayó desde la torre.",
          partes: [
            { nivel: "Exploradora", q: "Con el mapa del móvil, ¿cuántos kilómetros hay en línea recta de Tréveris (Trier) a Colonia?", a: "Unos 140 km.", pista: "Buscad Trier en el mapa y comparad con la escala." },
            { nivel: "Experta", q: "La leyenda tiene algo de verdad. ¿Por qué un canal de agua era tan importante para una ciudad romana?", a: "Traía agua limpia para beber, para las fuentes y para los baños.", pista: "Pensad en todo lo que se hace con agua en una ciudad sin grifos." }
          ],
          historia: "Los romanos construyeron de verdad un acueducto de casi 100 km desde las montañas del Eifel hasta Colonia, casi todo bajo tierra. Siglos después la gente no entendía quién podía haber hecho algo tan enorme, y de ahí salió la leyenda del diablo." },
        { id: "dom-reyes", t: "obs", c: 1, dentro: true, titulo: "Los tres Reyes Magos", donde: "Dentro de la catedral, detrás del altar mayor.",
          texto: "Detrás del altar hay un cofre dorado enorme. Dice la tradición que guarda los restos de los Reyes Magos, traídos desde Milán en 1164.",
          partes: [{ nivel: "Las dos", q: "¿Cuántas coronas tiene el escudo de Colonia?", a: "3, una por cada Rey Mago.", pista: "Buscad el escudo en una bandera, un tranvía o una tapa de alcantarilla." }],
          historia: "Por tener las reliquias de los Reyes Magos, Colonia se llenó de peregrinos durante siglos, y la catedral se construyó tan grande precisamente para ellos. El cofre es el relicario más grande del mundo occidental." },
        { id: "dom-ventana", t: "duo", c: 2, dentro: true, titulo: "La ventana de píxeles", donde: "Dentro de la catedral.",
          duo: { irene: "Busca una vidriera de 2007 hecha con más de 11.000 cuadraditos de colores.", julia: "Está en el lado derecho, mirando hacia el altar." },
          partes: [{ nivel: "Las dos", q: "Cuando la encontréis: ¿a qué os recuerda?", a: "Respuesta libre (a los píxeles de una pantalla)." }],
          historia: "La diseñó el pintor Gerhard Richter. Tiene 11.263 cuadraditos de 72 colores, y el lugar de cada color se decidió en parte al azar con un ordenador. Al cardenal de entonces no le gustó: decía que parecía más una mezquita que una iglesia." },
        { id: "dom-bombas", t: "leyenda", c: 1, titulo: "14 bombas",
          texto: "En la Segunda Guerra Mundial le cayeron 14 bombas y siguió en pie, aunque casi toda la ciudad a su alrededor quedó destruida. Se cuenta que los pilotos usaban sus torres para orientarse y por eso no las tiraron.",
          partes: [
            { nivel: "Exploradora", q: "La catedral aguantó, pero un vecino famoso por el que pasan trenes no. ¿Qué construcción de al lado fue destruida en 1945?", a: "El puente Hohenzollern (lo volaron los propios alemanes).", pista: "Miradlo desde la plaza: está lleno de candados." },
            { nivel: "Experta", q: "Buscad en la fachada piedras más claras o de otro color. ¿Qué creéis que son?", a: "Parches de reparaciones. El más famoso, la \"Domplombe\", se tapó deprisa con ladrillos durante la guerra y se recubrió de piedra en 2005.", pista: "Mirad la parte baja de la torre norte (la de la izquierda mirando la fachada)." }
          ],
          historia: "En 1945 alrededor del 90 % del centro de Colonia estaba en ruinas. Las fotos de la catedral sola, en pie entre escombros, dieron la vuelta al mundo. Las obras de reparación no han terminado nunca: siempre hay andamios en algún sitio." },
        { id: "dom-torre", t: "acertijo", c: 2, opcional: true, titulo: "533 escalones (opcional, de pago)",
          texto: "Subid a la torre sur. Julia cuenta los escalones del primer tramo e Irene calcula cuántos faltan hasta 533.",
          partes: [{ nivel: "Las dos", q: "Dentro cuelga una campana enorme. ¿A qué santo está dedicada la catedral?", a: "A San Pedro.", pista: "La campana se llama \"Pitter\", que en el dialecto de Colonia es…" }],
          historia: "Dentro cuelga el \"Dicker Pitter\" (Pedro el Gordo), una campana de 24 toneladas, lo que pesan cuatro elefantes. Se llama así porque la catedral está dedicada a San Pedro, y en el dialecto de Colonia Pedro se dice \"Pitter\". Solo suena en las grandes fiestas." }
      ]
    },
    {
      id: "puente", n: 2, nombre: "El puente de los candados", aleman: "Hohenzollernbrücke",
      puntos: [[50.94145, 6.96410], [50.94155, 6.96880]],
      llegada: "Por este puente pasan más de 1.200 trenes al día. Desde 2008 las parejas cuelgan candados con sus nombres y tiran la llave al Rin. Ya hay unos 450.000 y pesan entre 40 y 60 toneladas.",
      aviso: "El 31 de diciembre a partir de las 18:00 hay mucha gente y no se pueden llevar petardos. Mejor de día.",
      retos: [
        { id: "pu-elefantes", t: "acertijo", c: 2, titulo: "¿Cuántos elefantes?",
          partes: [
            { nivel: "Exploradora", q: "Contad los candados de un trozo de valla del ancho de vuestra mano y multiplicad por 10. Después: si todos los candados del puente pesan unas 48 toneladas y un elefante pesa 6, ¿cuántos elefantes son?", a: "8 elefantes.", pista: "48 ÷ 6." },
            { nivel: "Experta", q: "Si pasan 1.200 trenes al día, ¿cuántos pasan en una hora de media?", a: "50 trenes por hora.", pista: "Un día tiene 24 horas." }
          ],
          historia: "En 2011 la compañía de trenes dijo que iba a quitar los candados por el peso. Hubo tantas protestas que se echó atrás, y ahora los candados son casi un monumento más de la ciudad." },
        { id: "pu-trenes", t: "obs", c: 1, titulo: "Cuenta trenes",
          texto: "Quedaos 5 minutos en el puente y contad los trenes.",
          partes: [{ nivel: "Las dos", q: "¿Os sale más o menos que la media? (50 por hora son unos 4 en 5 minutos.)", a: "Depende: en hora punta pasan muchos más." }],
          historia: "La estación central de Colonia, justo al lado del puente, es una de las más transitadas de Alemania: por ella pasan unos 1.300 trenes y más de 300.000 personas al día." },
        { id: "pu-raro", t: "foto", c: 1, foto: true, titulo: "El candado más raro",
          texto: "Haced una foto al candado más grande, más gracioso o con la forma más rara que encontréis.",
          partes: [{ nivel: "Las dos", q: "¿Quién encuentra el más raro? (Valen los dos para el equipo.)" }],
          historia: "Hay candados con forma de corazón, de bicicleta, gigantes de más de un palmo… e incluso algunos con fechas de boda grabadas de hace más de 15 años." },
        { id: "pu-liebe", t: "aleman", c: 2, foto: true, titulo: "Amor en alemán",
          texto: "Buscad un candado que diga \"Liebe\" (amor) o \"für immer\" (para siempre) y haced una foto.",
          partes: [{ nivel: "Experta", q: "Bonus: ¿cómo diríais \"te quiero\" en alemán?", a: "Ich liebe dich.", pista: "\"Ich\" es yo y \"dich\" es a ti." }],
          palabras: ["Liebe", "für immer"],
          historia: "\"Liebe\" viene de la misma raíz que la palabra inglesa \"love\". El alemán y el inglés son lenguas primas: por eso hay tantas palabras parecidas, como Haus y house." },
        { id: "pu-jinetes", t: "obs", c: 1, titulo: "Los cuatro jinetes",
          partes: [{ nivel: "Las dos", q: "¿Cuántas estatuas de reyes a caballo hay en las dos orillas del puente?", a: "4, dos en cada orilla.", pista: "Mirad en las dos entradas del puente, a este lado y al otro del Rin." }],
          historia: "Son reyes y emperadores de Prusia, la familia Hohenzollern. El último, Guillermo II, inauguró el puente en 1911. En 1945 el propio ejército alemán lo voló para frenar a los aliados, y se reconstruyó después." },
        { id: "pu-deutz", t: "duo", c: 2, foto: true, titulo: "Postal desde Deutz", donde: "Al otro lado del Rin (barrio de Deutz).",
          duo: { irene: "Cruzad el puente andando hasta la otra orilla. Tú eliges el sitio exacto de la foto.", julia: "Cuando lleguéis, formad un corazón juntas con las manos y que la catedral quede DENTRO del corazón." },
          partes: [{ nivel: "Las dos", q: "¡Haced la foto juntas!" }],
          historia: "Deutz era un pueblo aparte, al otro lado del río, que los romanos fortificaron para vigilar a las tribus germanas. Colonia no lo absorbió hasta 1888." }
      ]
    },
    {
      id: "altstadt", n: 3, nombre: "El casco antiguo", aleman: "Altstadt",
      puntos: [[50.93825, 6.95930], [50.93850, 6.96040]],
      llegada: "Colonia es una ciudad de leyendas y chistes. Aquí vivían unos duendecillos que trabajaban de noche, hay una cara de piedra que saca la lengua a la gente desde hace casi 600 años y dos estatuas que protagonizan los chistes de la ciudad.",
      retos: [
        { id: "al-cara", t: "obs", c: 1, titulo: "La cara burlona", donde: "Torre del Ayuntamiento (Rathaus), junto a la plaza Alter Markt.",
          texto: "En la torre del Ayuntamiento hay una cara, el \"Platzjabbeck\", que abre la boca y saca la lengua a las horas en punto.",
          partes: [{ nivel: "Las dos", q: "Encontradla y esperad a verla sacar la lengua. ¿Lo habéis visto?", pista: "Mirad la torre desde la plaza Alter Markt, debajo del reloj." }],
          historia: "La pusieron en 1445 y nadie sabe bien por qué. Una teoría es que era una burla a los ricos de la ciudad. \"Jabbeck\" en dialecto es alguien que abre la boca de par en par." },
        { id: "al-duendes", t: "leyenda", c: 2, titulo: "Los duendes de Colonia", donde: "Fuente de los Heinzelmännchen, junto a la cervecería Früh (cerca de la catedral).",
          texto: "Cuenta la leyenda que estos duendecillos hacían por la noche el trabajo de panaderos, sastres y carpinteros mientras dormían. Una noche la mujer del sastre quiso verlos y esparció guisantes por la escalera. Se resbalaron, se enfadaron y no volvieron nunca.",
          partes: [
            { nivel: "Exploradora", q: "Mirad la estatua de la mujer. ¿Qué dos cosas usó para descubrir a los duendes? Extra: ¿cómo se dicen guisantes en alemán?", a: "Guisantes en la escalera y un farol para verlos. En alemán: Erbsen.", pista: "La palabra alemana empieza por E." },
            { nivel: "Experta", q: "Buscad en la fuente la escena de la mujer con el farol y contad cuántos duendes aparecen en la escena.", a: "Contadlos vosotras: la respuesta está en la fuente." }
          ],
          palabras: ["Erbsen"],
          historia: "La fuente se hizo en 1899. Los duendes salen en relieve trabajando de panaderos, carniceros o carpinteros. Por eso a los vecinos trabajadores de Colonia a veces se les llama \"Heinzelmännchen\"." },
        { id: "al-tunnes", t: "foto", c: 1, foto: true, titulo: "Tünnes y Schäl", donde: "Cerca de la iglesia Groß St. Martin.",
          texto: "Hay dos estatuas de bronce. Tünnes es el bonachón de la nariz gorda y Schäl el listillo. Frotad la nariz de Tünnes, que dicen que da suerte, y haced la foto.",
          partes: [{ nivel: "Las dos", q: "¿Por qué creéis que la nariz brilla tanto?", a: "Porque miles de turistas la frotan cada día." }],
          historia: "Tünnes y Schäl son los protagonistas de los chistes de Colonia, como en España los de \"Jaimito\". Salían en el teatro de marionetas Hänneschen, que existe desde 1802 y todavía funciona." },
        { id: "al-jan", t: "aleman", c: 2, titulo: "Si lo hubiera sabido", donde: "Plaza Alter Markt, fuente con un soldado.",
          texto: "La leyenda: Jan von Werth era un mozo pobre que pidió matrimonio a Griet y ella le dijo que no. Se hizo soldado y volvió años después como general. Ella, que vendía fruta en el mercado, le dijo \"Jan, wer et hätt jewoss\".",
          partes: [{ nivel: "Las dos", q: "¿Qué significa la frase? Decidla en voz alta.", a: "\"Si lo hubiera sabido\".", pista: "Griet se arrepiente de haberle dicho que no." }],
          palabras: ["Jan, wer et hätt jewoss"],
          historia: "Jan von Werth existió de verdad: fue un general famoso de la Guerra de los Treinta Años (1618-1648). La historia de amor con Griet es leyenda, pero cada carnaval se representa su encuentro en la ciudad." },
        { id: "al-calles", t: "aleman", c: 2, titulo: "Calles que se comen",
          texto: "Buscad una calle cuyo nombre lleve comida o un animal y haced una foto del cartel.",
          foto: true,
          partes: [{ nivel: "Las dos", q: "¿Qué significa el nombre que habéis encontrado?", a: "Ejemplos: Salzgasse (calle de la sal), Fischmarkt (mercado del pescado), Heumarkt (mercado del heno).", pista: "\"Markt\" es mercado y \"Gasse\" es callejuela." }],
          historia: "En la Edad Media cada calle se especializaba en algo: allí se vendía la sal, el pescado o el heno para los caballos. Por eso muchas calles del centro todavía tienen nombre de mercado." }
      ]
    },
    {
      id: "heinzels", n: 4, nombre: "El mercadillo de los duendes", aleman: "Heinzels Wintermärchen (Heumarkt)",
      puntos: [[50.93605, 6.96080]],
      llegada: "Este mercadillo está dedicado a los duendes de la leyenda y tiene una pista de hielo con caminos y un puente. Está abierto todos los días del viaje, también el 1 de enero.",
      aviso: "29-30 dic: 11:00-22:00. 31 dic y 1 ene: 11:00-21:00. Entrar es gratis.",
      retos: [
        { id: "he-pedid", t: "aleman", c: 2, titulo: "Pedid como alemanas",
          texto: "Pedid vosotras mismas \"Einen Kinderpunsch, bitte\" (un ponche sin alcohol, por favor) o \"Eine heiße Schokolade, bitte\" y decid \"Danke schön\" al terminar.",
          partes: [{ nivel: "Las dos", q: "¿Os han entendido a la primera?" }],
          palabras: ["Einen Kinderpunsch, bitte", "Eine heiße Schokolade, bitte", "Danke schön"],
          historia: "En los mercadillos alemanes las tazas son de recuerdo y tienen \"Pfand\", una fianza de unos euros. Si devolvéis la taza os devuelven el dinero; si os la quedáis, es vuestra." },
        { id: "he-caza", t: "obs", c: 1, titulo: "Caza de duendes",
          partes: [
            { nivel: "Exploradora", q: "Encontrad 3 duendes en la decoración de los puestos." },
            { nivel: "Experta", q: "Encontrad también la oficina de correos de Navidad, que usa sellos de duendes." }
          ],
          historia: "La leyenda se hizo famosa en 1836 con un poema de August Kopisch. Termina con una queja: desde que se fueron los duendes, cada uno tiene que hacerse su propio trabajo." },
        { id: "he-puesto", t: "duo", c: 2, titulo: "Adivina el puesto",
          duo: { irene: "Elige un puesto en secreto y descríbeselo a Julia sin decir qué vende. Luego te toca adivinar a ti.", julia: "Adivina el puesto que te describe Irene. Luego elige tú uno y descríbeselo sin decir qué vende." },
          partes: [{ nivel: "Las dos", q: "¿Habéis acertado las dos?" }],
          historia: "Los mercadillos de Navidad nacieron en Alemania hace más de 600 años. Uno de los más antiguos es el de Dresde, que se celebra desde 1434." },
        { id: "he-reibe", t: "comida", c: 1, titulo: "Reibekuchen",
          texto: "Probad las tortitas de patata típicas de Colonia, con compota de manzana.",
          partes: [{ nivel: "Las dos", q: "Ponedles nota del 1 al 10.", nota: true }],
          historia: "En Colonia se llaman \"Rievkooche\" en dialecto. Antes se comían los viernes, cuando la gente no comía carne. Lo de la compota de manzana parece raro, pero queda riquísimo." }
      ]
    },
    {
      id: "rin", n: 5, nombre: "La orilla del Rin y el Fischmarkt", aleman: "Rheinufer / Fischmarkt",
      puntos: [[50.93740, 6.96240]],
      llegada: "El Rin nace en los Alpes suizos y llega al mar del Norte en Países Bajos después de unos 1.230 km. Los alemanes lo llaman \"Vater Rhein\", padre Rin. A veces se desborda: en 1784 el agua subió más de 13 metros en Colonia.",
      retos: [
        { id: "ri-hacia", t: "acertijo", c: 2, titulo: "¿Hacia dónde va?",
          partes: [
            { nivel: "Exploradora", q: "Tirad una hoja al agua desde la orilla y mirad hacia dónde va. ¿Hacia qué punto cardinal fluye el Rin aquí?", a: "Hacia el norte, hacia el mar.", pista: "Usad la brújula del móvil o el mapa." },
            { nivel: "Experta", q: "¿Por cuántos países pasa o hace frontera el Rin?", a: "6: Suiza, Liechtenstein, Austria, Alemania, Francia y Países Bajos.", pista: "Hay uno muy pequeño entre Suiza y Austria." }
          ],
          historia: "El Rin es una de las rutas de barcos más transitadas del mundo. Los romanos lo usaron como frontera: a este lado era el Imperio y al otro las tribus germanas." },
        { id: "ri-casas", t: "foto", c: 1, foto: true, titulo: "Casas de colores", donde: "Fischmarkt, junto al río.",
          texto: "La foto de las casas estrechas y de colores del Fischmarkt, con la torre de Groß St. Martin detrás.",
          partes: [{ nivel: "Las dos", q: "¿Cuántas casas de colores distintos caben en vuestra foto?" }],
          historia: "Casi todo el casco antiguo quedó destruido en la guerra. Estas casas se reconstruyeron en los años 50 imitando las antiguas, que eran tan estrechas porque dentro de la muralla había muy poco sitio." },
        { id: "ri-agua", t: "obs", c: 2, titulo: "Hasta aquí llegó el agua",
          texto: "En algunas fachadas del casco antiguo hay placas con líneas y años que marcan hasta dónde subió el Rin en las inundaciones.",
          partes: [{ nivel: "Las dos", q: "Encontrad una y apuntad el año más antiguo.", respuestaLibre: true, pista: "Mirad las fachadas del Fischmarkt y las calles que bajan al río, a la altura de la cabeza o más arriba." }],
          historia: "En la inundación de 1784, tras un invierno muy frío, el hielo del río se rompió de golpe y el agua subió más de 13 metros. Hoy Colonia tiene muros móviles que se montan cuando el Rin crece." },
        { id: "ri-barcos", t: "obs", c: 1, titulo: "Barcos a la vista",
          partes: [
            { nivel: "Exploradora", q: "Contad los barcos que pasan en 5 minutos." },
            { nivel: "Experta", q: "¿De qué países son sus banderas?", pista: "Los más habituales: Alemania, Países Bajos, Bélgica y Suiza." }
          ],
          historia: "Muchos barcos del Rin son casas flotantes: las familias de marineros viven a bordo, y a veces se ve un coche aparcado en la cubierta para usarlo en los puertos." }
      ]
    },
    {
      id: "puerto", n: 6, nombre: "El puerto y el Museo del Chocolate", aleman: "Rheinauhafen / Schokoladenmuseum",
      puntos: [[50.93210, 6.96440], [50.92960, 6.96420]],
      llegada: "Esto era un puerto lleno de grúas y almacenes. Hoy hay tres edificios con forma de grúa al revés, los Kranhäuser, y un museo del chocolate.",
      aviso: "Museo del Chocolate (opcional): 29-30 dic y 1 ene 10:00-18:00; 31 dic 10:00-16:00. Mercado de Año Nuevo del puerto: 26 dic - 3 ene, gratis.",
      retos: [
        { id: "po-gruas", t: "obs", c: 1, titulo: "Grúas gigantes", donde: "Los tres edificios Kranhäuser, en el muelle.",
          partes: [
            { nivel: "Exploradora", q: "Elegid una de las grúas y contad sus pisos desde abajo. Luego señalad qué parte sería el brazo de la grúa.", a: "Unos 17 pisos. El brazo es la parte de arriba que sobresale hacia el río." },
            { nivel: "Experta", q: "¿Por qué creéis que tienen esa forma?", a: "En homenaje a las grúas del antiguo puerto.", pista: "Buscad grúas viejas de verdad y raíles en el suelo." }
          ],
          historia: "Las Kranhäuser se terminaron entre 2008 y 2011. Una es de oficinas y otra de pisos, y tienen unas vistas del Rin y de la catedral de las mejores de la ciudad." },
        { id: "po-rad", t: "aleman", c: 2, titulo: "Rueda gigante",
          texto: "En el mercado de Año Nuevo hay una noria. En alemán se dice \"Riesenrad\".",
          partes: [{ nivel: "Las dos", q: "Si \"Rad\" es rueda, ¿qué significa \"Riese\"?", a: "Gigante. Riesenrad = rueda gigante.", pista: "Pensad en el tamaño de la noria." }],
          palabras: ["Riesenrad"],
          historia: "En alemán se juntan palabras para hacer otras nuevas. Por eso salen palabras larguísimas como \"Weihnachtsmarkt\" (mercado de Navidad) o \"Schokoladenmuseum\"." },
        { id: "po-cacao", t: "acertijo", c: 2, titulo: "De dónde viene el cacao",
          partes: [{ nivel: "Las dos", q: "¿De qué continente viene el cacao y quién lo trajo a Europa por primera vez?", a: "De América. Lo trajeron los españoles.", pista: "Mirad el escudo de vuestro país…" }],
          historia: "Los aztecas lo tomaban amargo y con picante, y usaban las semillas de cacao como moneda. En España le añadieron azúcar y desde aquí se puso de moda en toda Europa." },
        { id: "po-museo", t: "obs", c: 2, opcional: true, dentro: true, titulo: "Dentro del museo (opcional, de pago)",
          texto: "Si entráis en el Museo del Chocolate: buscad el invernadero tropical con árboles de cacao de verdad.",
          partes: [
            { nivel: "Exploradora", q: "¿De qué color es el fruto del cacao (la mazorca) en el árbol?", a: "Puede ser verde, amarillo, naranja o rojizo según lo maduro que esté." },
            { nivel: "Experta", q: "¿Crece el fruto en las ramas o pegado al tronco?", a: "Pegado al tronco y a las ramas gordas." }
          ],
          historia: "El museo lo abrió en 1993 un fabricante de chocolate. El árbol del cacao solo crece cerca del ecuador, donde hace calor y humedad todo el año." }
      ]
    },
    {
      id: "4711", n: 7, nombre: "La calle del perfume", aleman: "Glockengasse 4711",
      puntos: [[50.93860, 6.95240]],
      llegada: "El \"agua de colonia\" se llama así por esta ciudad. Cuando los soldados de Napoleón ocuparon Colonia, numeraron todas las casas, y a la casa de este perfume le tocó el número 4711. Hoy es una de las marcas más antiguas de Alemania.",
      retos: [
        { id: "47-himno", t: "acertijo", c: 2, titulo: "Un himno misterioso", donde: "Fachada del edificio 4711, en Glockengasse.",
          texto: "En la fachada hay un carillón que suena a las horas en punto, de 9 a 19 horas. Salen figuritas de soldados.",
          partes: [{ nivel: "Las dos", q: "Escuchad el himno: ¿de qué país es?", a: "De Francia: es la Marsellesa.", pista: "Mirad los uniformes de las figuritas." }],
          historia: "Los franceses ocuparon Colonia en 1794, cuando nacía la marca. Después del himno suena otra melodía, \"Treuer Husar\", muy querida en la ciudad." },
        { id: "47-huele", t: "obs", c: 1, dentro: true, titulo: "Huele a Colonia",
          texto: "Entrad en la tienda y buscad la fuente de la que sale agua de colonia.",
          partes: [
            { nivel: "Exploradora", q: "¿De qué dos colores es la etiqueta del frasco clásico?", a: "Turquesa y dorado." },
            { nivel: "Experta", q: "Si los franceses numeraron las casas de toda la ciudad seguidas, ¿qué os dice el número 4711 sobre cuántas casas tenía Colonia? Extra: ¿qué significa \"Eau de Cologne\"?", a: "Que tenía más de 4.700 casas. \"Eau de Cologne\" es \"agua de Colonia\" en francés." }
          ],
          historia: "Al principio el agua de colonia se vendía como medicina: se decía que se podía beber y que curaba casi todo. La receta sigue siendo secreta." }
      ]
    },
    {
      id: "romanos", n: 8, nombre: "La Colonia romana", aleman: "Römisches Köln",
      puntos: [[50.94200, 6.95770], [50.94070, 6.94620]],
      llegada: "Colonia la fundaron los romanos hace casi 2.000 años. Su nombre completo era Colonia Claudia Ara Agrippinensium, en honor de Agripina, una emperatriz romana que nació aquí. De ahí viene \"Köln\" en alemán.",
      retos: [
        { id: "ro-puerta", t: "obs", c: 1, foto: true, titulo: "La puerta de hace 2.000 años", donde: "En la plaza de la catedral, lado norte (hacia la estación).",
          texto: "En la plaza de la catedral hay un arco de piedra que era la puerta norte de la ciudad romana. Encontradlo y haced una foto pasando por debajo.",
          partes: [{ nivel: "Las dos", q: "Es bastante estrecho para ser la entrada de una gran ciudad. ¿Por qué será?", a: "Porque era solo el paso lateral, para la gente a pie. Los carros entraban por un arco central mucho más grande.", pista: "Pensad en quién pasaba por aquí y quién necesitaba más sitio." }],
          historia: "El arco central, el de los carros, medía más de 5 metros de ancho y llevaba grabadas las letras CCAA, las iniciales de la ciudad romana. Se conserva en el Museo Romano-Germánico. La muralla romana medía casi 4 km." },
        { id: "ro-torre", t: "foto", c: 1, foto: true, titulo: "La torre con dibujos", donde: "Römerturm, en la esquina de Zeughausstraße con St.-Apern-Straße.",
          texto: "Es una torre romana con dibujos hechos con piedras de colores.",
          partes: [{ nivel: "Exploradora", q: "Dibujad una de las figuras en una servilleta y fotografiad el dibujo junto a la torre." }],
          historia: "Es una de las torres romanas mejor conservadas de Alemania. Durante siglos se usó como… ¡retrete público! Por eso se salvó: a nadie le interesaba derribarla." },
        { id: "ro-numeros", t: "acertijo", c: 2, titulo: "Números romanos",
          partes: [
            { nivel: "Exploradora", q: "Los romanos fundaron la ciudad en el año 50. ¿Cómo se escribe 50 en números romanos?", a: "L", pista: "I=1, V=5, X=10, L=?" },
            { nivel: "Experta", q: "¿Cómo se escribe 2027 en números romanos?", a: "MMXXVII", pista: "M=1000, X=10, V=5, I=1." }
          ],
          historia: "En la catedral y en muchos edificios hay fechas en números romanos. Buscad alguno por la ciudad: os servirá de práctica." },
        { id: "ro-agripina", t: "leyenda", c: 1, titulo: "¿Quién era Agripina?",
          texto: "Agripina nació en Colonia, fue emperatriz de Roma y madre de un emperador muy famoso. Pidió que su pueblo natal fuera ciudad romana.",
          partes: [{ nivel: "Las dos", q: "¿De qué emperador famoso fue madre?", a: "De Nerón.", pista: "Dicen que tocaba la lira mientras Roma ardía." }],
          historia: "Gracias a Agripina, en el año 50 el pueblo se convirtió en \"colonia\" romana, la categoría más alta de ciudad. Los habitantes siguieron llamándola \"Colonia\", y de ahí salieron Köln en alemán y Cologne en francés." }
      ]
    }
  ],

  comodines: [
    { grupo: "En el hotel", retos: [
      { id: "co-morgen", t: "aleman", c: 2, titulo: "Buenos días en alemán",
        texto: "Saludad en recepción con \"Guten Morgen\" y despedidos con \"Danke schön, tschüss\".",
        partes: [{ nivel: "Las dos", q: "¿Os han contestado en alemán?" }],
        palabras: ["Guten Morgen", "Danke schön", "Tschüss"],
        historia: "En el sur de Alemania se saluda con \"Grüß Gott\" y en el norte con \"Moin\". En Colonia, con \"Hallo\" o \"Tach\" (de Guten Tag)." },
      { id: "co-carteles", t: "aleman", c: 2, titulo: "Detectives de carteles",
        texto: "Encontrad en el hotel 3 carteles en alemán y adivinad qué significan.",
        partes: [{ nivel: "Las dos", q: "¿Qué carteles habéis encontrado?", a: "Ejemplos: Ausgang (salida), Notausgang (salida de emergencia), Aufzug (ascensor).", pista: "Mirad junto a puertas y ascensores." }],
        palabras: ["Ausgang", "Notausgang", "Aufzug"],
        historia: "\"Not\" significa emergencia o necesidad, así que \"Notausgang\" es literalmente \"salida de emergencia\". El alemán funciona como un Lego de palabras." },
      { id: "co-desayuno", t: "comida", c: 1, titulo: "Desayuno alemán",
        texto: "Probad algo típico del desayuno alemán, como los panecillos \"Brötchen\" o el \"Quark\".",
        partes: [{ nivel: "Las dos", q: "Ponedle nota del 1 al 10.", nota: true }],
        palabras: ["Brötchen", "Quark"],
        historia: "Alemania presume de tener más de 3.000 tipos de pan distintos. Los panaderos alemanes tienen incluso un registro oficial de panes." }
    ]},
    { grupo: "Comiendo", retos: [
      { id: "co-pide", t: "aleman", c: 2, titulo: "Pide tú",
        texto: "Una de las dos pide su plato diciendo \"Ich möchte…, bitte\" (quisiera…, por favor). La siguiente vez pide la otra.",
        partes: [{ nivel: "Las dos", q: "¿Qué habéis pedido?" }],
        palabras: ["Ich möchte…, bitte"],
        historia: "En Alemania la propina se da al pagar diciendo el total redondeado: si son 18 €, se dice \"20, bitte\" y el camarero se queda el resto." },
      { id: "co-hahn", t: "acertijo", c: 2, titulo: "El medio pollo que no es pollo",
        texto: "En las cervecerías de Colonia hay un plato que se llama \"Halver Hahn\", medio pollo.",
        partes: [{ nivel: "Las dos", q: "¿Qué es en realidad?", a: "Un panecillo de centeno con queso.", pista: "Buscadlo en la carta: no lleva carne." }],
        historia: "Es una broma de la ciudad, y nadie sabe seguro de dónde viene el nombre. Una teoría: un hombre apostó que pediría \"medio pollo\" y le sirvieron un panecillo con queso." },
      { id: "co-himmel", t: "comida", c: 1, titulo: "Cielo y tierra",
        texto: "Buscad en una carta el plato \"Himmel un Ääd\" (cielo y tierra).",
        partes: [{ nivel: "Las dos", q: "¿Qué es el cielo y qué es la tierra?", a: "Las manzanas (de los árboles, el cielo) y las patatas (de la tierra).", pista: "Uno crece en los árboles y el otro bajo tierra." }],
        historia: "Se sirve con morcilla frita. Es uno de los platos más típicos de Colonia y del oeste de Alemania." },
      { id: "co-rayas", t: "obs", c: 1, titulo: "Las rayas de papá",
        texto: "En las cervecerías el camarero, el \"Köbes\", trae vasos pequeños de cerveza Kölsch sin que se los pidas y hace una raya en el posavasos por cada uno. Solo para cuando tapas el vaso con el posavasos.",
        partes: [{ nivel: "Las dos", q: "Contad las rayas del posavasos de papá.", respuestaLibre: true }],
        historia: "Los Köbes llevan delantal azul y tienen fama de bromistas y algo bordes, y forma parte de la gracia. Si pides agua, a veces te contestan: \"¿Y también quieres jabón?\"." }
    ]},
    { grupo: "En el tranvía o paseando", retos: [
      { id: "co-escudo", t: "obs", c: 2, foto: true, titulo: "El escudo secreto",
        texto: "Buscad el escudo de Colonia en cualquier sitio: una bandera, un edificio, un tranvía. Tiene 3 coronas y 11 llamitas negras.",
        partes: [{ nivel: "Las dos", q: "Hacedle una foto." }],
        historia: "Las coronas son por los Reyes Magos y las 11 llamas por Santa Úrsula y sus compañeras, que según la leyenda murieron aquí. Por eso el 11 es el número de Colonia: el carnaval empieza el 11 del 11 a las 11:11." },
      { id: "co-parada", t: "aleman", c: 2, titulo: "Próxima parada",
        texto: "Escuchad el anuncio \"Nächste Haltestelle…\" (próxima parada) y repetid el nombre de la parada con el mejor acento posible.",
        partes: [{ nivel: "Las dos", q: "¿Qué parada era?" }],
        palabras: ["Nächste Haltestelle"],
        historia: "Parte del tranvía de Colonia va bajo tierra por el centro. Al metro-tranvía los de Colonia le llaman \"KVB\", por la empresa que lo lleva." },
      { id: "co-dieresis", t: "duo", c: 2, titulo: "Caza de diéresis",
        duo: { irene: "Tú buscas palabras con ä y con ß en carteles y anuncios.", julia: "Tú buscas palabras con ü y con ö en carteles y anuncios." },
        partes: [{ nivel: "Las dos", q: "Juntas tenéis que llegar a 10 palabras en un trayecto." }],
        historia: "La ß se llama \"Eszett\" y suena como una s fuerte. En Suiza no la usan: escriben \"ss\" en su lugar." },
      { id: "co-ley", t: "leyenda", c: 2, titulo: "La ley de Colonia",
        texto: "Los de Colonia tienen una \"ley\" de broma con frases en su dialecto, el Kölsches Grundgesetz. El artículo 3 dice \"Et hätt noch immer jot jejange\": al final todo ha salido siempre bien.",
        partes: [{ nivel: "Las dos", q: "Usad la frase la próxima vez que algo salga mal en el viaje. ¿Cuándo la habéis usado?" }],
        palabras: ["Et hätt noch immer jot jejange"],
        historia: "El artículo 1 dice \"Et es wie et es\" (las cosas son como son) y el 2 \"Et kütt wie et kütt\" (lo que venga, vendrá). Mucha gente de Colonia se las sabe de memoria." }
    ]},
    { grupo: "Especial Nochevieja y Año Nuevo", retos: [
      { id: "co-rutsch", t: "aleman", c: 2, titulo: "Buen resbalón",
        texto: "En Alemania, antes de Nochevieja, se desea \"Guten Rutsch!\", que significa \"¡buen resbalón!\" hacia el año nuevo. Decídselo a alguien el 30 o el 31.",
        partes: [{ nivel: "Las dos", q: "¿Qué os han contestado?" }],
        palabras: ["Guten Rutsch!"],
        historia: "Puede que no venga de resbalar: una teoría dice que viene de una palabra hebrea, \"rosch\", que significa principio. Sería desear un buen principio de año." },
      { id: "co-amuletos", t: "obs", c: 2, titulo: "Amuletos de la suerte",
        texto: "En Alemania son de buena suerte en Año Nuevo los cerditos (a veces de mazapán), los deshollinadores, los tréboles de cuatro hojas y las herraduras.",
        partes: [{ nivel: "Las dos", q: "Encontrad 3 en escaparates." }],
        historia: "Tener un cerdo era señal de que no pasarías hambre. Por eso en alemán \"Schwein haben\" (tener cerdo) significa tener suerte." },
      { id: "co-dinner", t: "leyenda", c: 1, titulo: "El mismo procedimiento de cada año",
        texto: "Cada Nochevieja la tele alemana pone \"Dinner for One\", un sketch inglés en blanco y negro de un mayordomo que se emborracha sirviendo una cena.",
        partes: [{ nivel: "Las dos", q: "Buscadlo en la tele del hotel el 31. ¿Contra qué tropieza siempre el mayordomo?", a: "Contra la cabeza de un tigre (una alfombra de piel de tigre)." }],
        historia: "Es de 1963 y dura 18 minutos. Casi nadie lo conoce en Inglaterra, pero en Alemania lo ve muchísima gente cada año. La frase famosa es \"The same procedure as every year\"." },
      { id: "co-neujahr", t: "aleman", c: 2, titulo: "Feliz año nuevo",
        texto: "El 1 de enero decid \"Frohes neues Jahr!\" a la primera persona que veáis.",
        partes: [{ nivel: "Las dos", q: "¿A quién se lo habéis dicho?" }],
        palabras: ["Frohes neues Jahr!"],
        historia: "En Alemania los petardos solo se pueden comprar los tres últimos días del año, y en Nochevieja se tiran millones." }
    ]}
  ],

  viaje: [
    { grupo: "En Málaga y en el aeropuerto", retos: [
      { id: "vi-falta", t: "acertijo", c: 2, titulo: "¿Cuánto falta?",
        partes: [
          { nivel: "Exploradora", q: "De Málaga a Colonia hay unos 1.900 km en línea recta y el avión va a unos 800 km por hora. ¿Cuántas horas tardaremos?", a: "Unas 2 horas y media (1.900 ÷ 800 ≈ 2,4).", pista: "¿Cuántas veces cabe 800 en 1.900?" },
          { nivel: "Experta", q: "¿Por encima de qué países pasaremos? Comprobadlo luego en el mapa de vuelo de la pantalla o del móvil.", a: "España, Francia y Alemania, y a veces Bélgica o Luxemburgo.", pista: "Colonia está muy cerca de la frontera con Bélgica y Países Bajos." }
        ],
        historia: "Los aviones no vuelan en línea recta perfecta: siguen \"autopistas del cielo\" que marcan los controladores aéreos." },
      { id: "vi-pantallas", t: "obs", c: 1, titulo: "Pantallas de salidas",
        partes: [
          { nivel: "Exploradora", q: "Buscad en las pantallas un vuelo a otra ciudad alemana que no sea Colonia.", pista: "Por ejemplo Düsseldorf, Frankfurt, Múnich, Berlín o Hamburgo." },
          { nivel: "Experta", q: "Apuntad la puerta y la hora de nuestro vuelo.", respuestaLibre: true }
        ],
        historia: "El aeropuerto de Colonia se llama Köln/Bonn porque lo comparte con Bonn, que fue la capital de Alemania Occidental hasta 1990." },
      { id: "vi-palabras", t: "aleman", c: 2, titulo: "Palabras de aeropuerto",
        texto: "Aprended \"Abflug\" (salida), \"Ankunft\" (llegada) y \"Flugzeug\" (avión).",
        partes: [{ nivel: "Las dos", q: "Buscad una de ellas escrita en el aeropuerto o en la tarjeta de embarque." }],
        palabras: ["Abflug", "Ankunft", "Flugzeug"],
        historia: "\"Flugzeug\" se forma con \"Flug\" (vuelo) y \"Zeug\" (cosa): una cosa que vuela." },
      { id: "vi-adios", t: "foto", c: 1, foto: true, titulo: "Adiós, Málaga",
        texto: "Una foto juntas con un avión detrás por la ventana.",
        partes: [{ nivel: "Las dos", q: "¿Se ve el avión entero?" }],
        historia: "El aeropuerto de Málaga es uno de los más antiguos de España: empezó a funcionar en 1919." }
    ]},
    { grupo: "En el avión (sin conexión)", retos: [
      { id: "vi-romanas", t: "leyenda", c: 1, titulo: "Dos ciudades romanas",
        texto: "Málaga y Colonia tienen algo en común: las dos fueron ciudades romanas. En Málaga queda el teatro romano junto a la Alcazaba, y en Colonia una puerta y una torre que buscaréis.",
        partes: [{ nivel: "Las dos", q: "¿Cómo se llamaba Málaga en tiempos de los romanos?", a: "Malaca.", pista: "Se parece mucho al nombre actual." }],
        historia: "Antes que los romanos, a Málaga llegaron los fenicios, que la fundaron hace unos 2.800 años. Colonia es más joven: unos 2.000 años." },
      { id: "vi-contar", t: "aleman", c: 2, titulo: "Contar en alemán",
        texto: "Aprended a contar del 1 al 10 con el audio de la app: eins, zwei, drei, vier, fünf, sechs, sieben, acht, neun, zehn.",
        partes: [
          { nivel: "Exploradora", q: "Contad del 1 al 10 sin mirar." },
          { nivel: "Experta", q: "En Colonia el número del perfume 4711 se dice \"siebenundvierzig elf\" (cuarenta y siete, once). Decidlo sin mirar." }
        ],
        palabras: ["eins zwei drei vier fünf sechs sieben acht neun zehn", "siebenundvierzig elf"],
        historia: "En alemán los números se dicen al revés que en español: 47 es \"siete y cuarenta\" (siebenundvierzig)." },
      { id: "vi-predicciones", t: "duo", c: 2, predicciones: true, titulo: "Predicciones secretas",
        duo: { irene: "Escribe en secreto 3 cosas que crees que verás en Colonia. Julia no puede verlas.", julia: "Escribe en secreto 3 cosas que crees que verás en Colonia. Irene no puede verlas." },
        partes: [{ nivel: "Las dos", q: "La app las guarda cerradas y las abre juntas al final del viaje. Cada acierto sale en el diploma." }],
        historia: "Los detectives de verdad también apuntan sus hipótesis antes de investigar, para comprobar después si acertaron." },
      { id: "vi-montanas", t: "obs", c: 1, titulo: "Montañas desde el cielo",
        partes: [{ nivel: "Las dos", q: "Si os toca ventanilla, buscad montañas con nieve. ¿Qué montañas creéis que son?", a: "Probablemente los Pirineos, la frontera entre España y Francia." }],
        historia: "En los Pirineos hay un país pequeñito, Andorra, que no tiene aeropuerto ni mar." }
    ]},
    { grupo: "Al aterrizar", retos: [
      { id: "vi-primer", t: "aleman", c: 2, titulo: "El primer alemán",
        texto: "Decid vuestro primer \"Guten Tag\" o \"Hallo\" a alguien en Alemania.",
        partes: [{ nivel: "Las dos", q: "¿A quién se lo habéis dicho?" }],
        palabras: ["Guten Tag", "Hallo"],
        historia: "\"Tag\" significa día. \"Guten Tag\" es literalmente \"buen día\"." },
      { id: "vi-frio", t: "acertijo", c: 1, titulo: "¿Cuánto frío hace?",
        partes: [{ nivel: "Las dos", q: "Mirad la temperatura en Colonia al aterrizar y comparadla con la que hacía en Málaga. ¿Cuántos grados de diferencia hay?", respuestaLibre: true, pista: "Resta la temperatura de Colonia a la de Málaga." }],
        historia: "Colonia tiene en invierno una media de unos 3 grados, y Málaga de unos 13. ¡Diez grados de diferencia!" }
    ]}
  ],

  diccionario: [
    ["Hallo / Guten Morgen", "jaló / gúten mórguen", "hola / buenos días"],
    ["Guten Tag", "gúten tag", "buenos días (buen día)"],
    ["Danke schön / Bitte", "dánke shön / bíte", "muchas gracias / por favor, de nada"],
    ["Tschüss", "chus", "adiós"],
    ["Ich möchte…", "ij möjte", "quisiera…"],
    ["Guten Rutsch!", "gúten ruch", "¡buen resbalón! (feliz salida de año)"],
    ["Frohes neues Jahr!", "fróes nóies yar", "¡feliz año nuevo!"],
    ["Dom / Brücke / Rhein", "dom / brüke / rain", "catedral / puente / Rin"],
    ["Liebe / für immer", "líbe / für ímer", "amor / para siempre"],
    ["Riesenrad", "rísenrad", "noria (rueda gigante)"],
    ["Nächste Haltestelle", "néjste jáltestéle", "próxima parada"],
    ["Ausgang / Eingang", "áusgang / áingang", "salida / entrada"],
    ["Abflug / Ankunft", "ápflug / ánkunft", "salida / llegada (de vuelos)"],
    ["Flugzeug", "flúgtsoig", "avión"],
    ["Erbsen", "érpsen", "guisantes"],
    ["eins, zwei, drei", "áins, tsvái, drái", "uno, dos, tres"],
    ["Kölle Alaaf!", "köle aláf", "¡viva Colonia! (grito de carnaval)"]
  ]
};
