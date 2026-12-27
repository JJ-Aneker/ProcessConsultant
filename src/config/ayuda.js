// Contenido de la ayuda y del manual de uso.
// Cada tema: { titulo, resumen, bloques: [{ titulo, puntos: [texto] }] }.
// El botón de ayuda elige el tema según la pantalla (ver temaDeRuta).

export const TEMAS = {
  inicio: {
    titulo: 'Inicio',
    resumen: 'Desde aquí empiezas un análisis nuevo, abres el ejemplo o vas a la biblioteca.',
    bloques: [
      {
        titulo: 'Qué puedes hacer',
        puntos: [
          '«Nuevo análisis» crea un análisis completo en seis pasos: datos, captura, diagnóstico, optimización, control y salidas.',
          '«Ver un ejemplo» abre el proceso «Preparar oferta a cliente» con los formularios ya rellenos. Es la forma más rápida de ver cómo funciona.',
          '«Biblioteca de procesos» muestra tus análisis y los que han publicado otras personas de tu empresa, con un panel de indicadores.',
          'En el menú, «Solo una parte del análisis» sirve si no necesitas los seis pasos: documentar un proceso, analizar un problema, optimizar o crear una checklist.'
        ]
      },
      {
        titulo: 'Tus cifras',
        puntos: [
          'Cuando tienes análisis, el inicio muestra cuántos llevas, las horas al año que se podrían liberar y los casos de uso de IA propuestos.',
          'Son estimaciones de la IA a partir de lo que contaste, no mediciones.'
        ]
      },
      {
        titulo: 'Tu empresa',
        puntos: [
          'Todo lo que ves es de tu empresa: tus análisis, la biblioteca, el contexto y las portadas. Otras empresas no ven nada de lo tuyo.',
          'Su nombre aparece abajo a la izquierda, debajo de tu correo.',
          'Si trabajas con varias empresas (por ejemplo, como consultor), cambia de una a otra pulsando tu correo y «Cambiar de empresa».'
        ]
      }
    ]
  },

  expedientes: {
    titulo: 'Mis análisis',
    resumen: 'La lista de tus análisis completos, con su avance paso a paso.',
    bloques: [
      {
        titulo: 'La lista',
        puntos: [
          'Los puntos de avance indican el estado de cada paso: gris pendiente, rojo generado sin aprobar, verde aprobado y naranja desactualizado.',
          'El icono de compartir junto al nombre indica que el análisis está publicado en la biblioteca.',
          'Busca por proceso, área o función con el buscador.',
          'Si eres administrador de la empresa, «Toda la empresa» muestra los análisis de todas las personas, con su autor. Puedes abrirlos, editarlos y borrarlos aunque no estén publicados; publicarlos o retirarlos de la biblioteca sigue siendo cosa de su autor.'
        ]
      },
      {
        titulo: 'Acciones',
        puntos: [
          '«Nuevo análisis» crea uno vacío; «Crear ejemplo» crea una copia del ejemplo para practicar.',
          'Duplicar crea una copia para analizar un proceso parecido sin empezar de cero.',
          'Borrar elimina el análisis. No se puede deshacer.'
        ]
      }
    ]
  },

  'paso-0': {
    titulo: 'Paso 0 · Datos del análisis',
    resumen: 'Qué proceso vas a analizar, de qué área y qué quieres conseguir.',
    bloques: [
      {
        titulo: 'Cómo rellenarlo',
        puntos: [
          'Los campos con asterisco son obligatorios. Hasta que estén completos no se puede pasar a la IA.',
          'Elige bien el área y la función: la IA usa el contexto de tu empresa para esa función.',
          'En el objetivo, di qué quieres conseguir con tus palabras: reducir tiempo, quitar errores, depender menos de una persona…'
        ]
      },
      {
        titulo: 'Guardado',
        puntos: [
          'Todo se guarda solo. Junto al título verás «Guardado», «Cambios sin guardar» o «Guardando…».',
          'Pulsa «Continuar» para ir al paso 1.'
        ]
      }
    ]
  },

  'paso-1': {
    titulo: 'Paso 1 · Capturar el proceso',
    resumen: 'Cuenta cómo se hace hoy. La IA lo ordena tal cual, sin mejorarlo todavía.',
    bloques: [
      {
        titulo: 'Si no quieres rellenarlo a mano',
        puntos: [
          '«Subir un documento»: sube un procedimiento, unas instrucciones, tus notas o un Excel con los pasos (Word, PDF con texto, Excel o texto; hasta 4 MB). La IA rellena el formulario.',
          'Antes de enviarlo ves el texto que se mandará a la IA y puedes borrar lo que no quieras. Si hay correos, teléfonos, DNI o cuentas bancarias, se ocultan. Los nombres de personas revísalos tú.',
          'El documento no se guarda: solo se queda lo que apliques al formulario.',
          '«Entrevista guiada»: la IA te pregunta lo que necesita, de una en una, y va rellenando el formulario. Puedes contestar «No lo sé» y cerrar a medias.',
          'En los dos casos revisas la propuesta y pulsas «Aplicar al formulario». Si ya habías escrito algo, eliges si se completan solo los campos vacíos o se sustituye.'
        ]
      },
      {
        titulo: 'Qué escribir',
        puntos: [
          'Explica el proceso como se lo contarías a un compañero nuevo, aunque sea desordenado: quién hace qué, con qué sistema y cuánto tarda.',
          'Usa roles («gestor de pedidos»), no nombres de personas.',
          'Indica la frecuencia y el volumen: sirven para calcular las horas al año que se pueden liberar.',
          'Si hay excepciones o atajos que se hacen en la práctica, cuéntalos: son los que más información dan.'
        ]
      },
      {
        titulo: 'Qué devuelve la IA',
        puntos: [
          'El proceso actual paso a paso, con roles, sistemas y tiempos, y un flujo de trabajo por roles.',
          'Señales de alerta: decisiones mal ubicadas, pasos que sobran o dependencias de una persona.',
          'Preguntas sobre lo que falta. Pulsa «Completar en el formulario» para añadirlo.'
        ]
      },
      {
        titulo: 'Revisar y aprobar',
        puntos: [
          'Haz clic en el lápiz de cualquier texto para corregirlo.',
          'Cuando esté bien, pulsa «Aprobar». Los pasos siguientes usan solo resultados aprobados.'
        ]
      }
    ]
  },

  'paso-2': {
    titulo: 'Paso 2 · Diagnosticar',
    resumen: 'Cuenta qué falla. La IA busca las causas y ordena las acciones por impacto.',
    bloques: [
      {
        titulo: 'Qué escribir',
        puntos: [
          'Describe los problemas que notas: retrasos, errores, reprocesos, quejas. No hace falta saber la causa.',
          'Si tienes datos (cuántas veces pasa, cuánto tarda), añádelos.'
        ]
      },
      {
        titulo: 'Qué devuelve la IA',
        puntos: [
          'Separa síntomas de causas y las clasifica por capa: proceso, roles, decisiones, sistemas, comunicación o externa.',
          'Acciones con impacto y esfuerzo, y una matriz de prioridades: «Hacer ya», «Planificar», «Si sobra tiempo» y «Descartar por ahora».',
          'Haz clic en una casilla de la matriz para filtrar las acciones.'
        ]
      },
      {
        titulo: 'Requisito',
        puntos: ['Necesita el proceso actual (paso 1) aprobado.']
      }
    ]
  },

  'paso-3': {
    titulo: 'Paso 3 · Optimizar',
    resumen: 'Indica qué se puede cambiar y cuánto. La IA diseña el proceso futuro.',
    bloques: [
      {
        titulo: 'Qué escribir',
        puntos: [
          'Qué se puede tocar y qué no: sistemas fijos, normas del grupo o de la casa matriz, presupuesto, plazos.',
          'Ideas que ya tengáis, aunque sean parciales.'
        ]
      },
      {
        titulo: 'Qué devuelve la IA',
        puntos: [
          'El proceso optimizado, con pasos nuevos, modificados o iguales, y la comparación con el actual en el flujo de trabajo.',
          'Mejoras rápidas y mejoras de fondo, con una hoja de ruta por fases.',
          'Oportunidades de IA: herramienta, qué hace, ahorro estimado y qué revisa una persona.',
          'Gráficos de antes y después: tiempo por ejecución, pasos y tiempo por rol.'
        ]
      },
      {
        titulo: 'IA con herramientas aprobadas',
        puntos: [
          'La IA propone primero las herramientas de IA aprobadas por tu empresa (las indica su administrador en «Configuración»). Cualquier otra la marca como «requiere aprobación».',
          'Cualquier otra se marca como «Requiere aprobación»: no la uses hasta que IT la apruebe.',
          'En el flujo, el interruptor «Resaltar IA y automatización» marca los pasos donde entran.'
        ]
      },
      {
        titulo: 'Requisito',
        puntos: ['Necesita aprobados el proceso actual y el diagnóstico.']
      }
    ]
  },

  'paso-4': {
    titulo: 'Paso 4 · Controlar',
    resumen: 'Una checklist objetiva (sí / no) para comprobar que el proceso optimizado se cumple.',
    bloques: [
      {
        titulo: 'Cómo funciona',
        puntos: [
          'No hay que rellenar nada: pulsa «Generar checklist».',
          'Cada punto se puede comprobar con un sí o un no. Úsala en revisiones o auditorías internas.',
          'Necesita el proceso optimizado aprobado.'
        ]
      }
    ]
  },

  'paso-5': {
    titulo: 'Paso 5 · Salidas',
    resumen: 'El SOP para quien ejecuta el proceso y el informe ejecutivo para la dirección del área.',
    bloques: [
      {
        titulo: 'Qué se genera',
        puntos: [
          'SOP: el procedimiento paso a paso para el equipo. Necesita aprobados el proceso optimizado y la checklist.',
          'Informe ejecutivo: qué funciona, qué no, decisiones para ahora y riesgos. Necesita aprobados captura, diagnóstico y optimización.'
        ]
      },
      {
        titulo: 'Exportar',
        puntos: [
          '«Exportar Word» genera el documento con el estilo del Document Generator de TheJTool: portada, ficha, índice, gráficos y contraportada.',
          'Puedes elegir el análisis completo o solo el informe ejecutivo, y la portada (también subir una propia en PNG).',
          '«Exportar Markdown» descarga el texto para pegarlo en otras herramientas.'
        ]
      }
    ]
  },

  biblioteca: {
    titulo: 'Biblioteca de procesos',
    resumen: 'Tus análisis completos y los que otras personas han publicado, con un panel de indicadores.',
    bloques: [
      {
        titulo: 'Filtros',
        puntos: [
          'Busca por proceso, área o autor, filtra por área y función, y elige «Todos», «Míos» o «De otros».',
          'Todos los indicadores y gráficos se recalculan con los filtros.'
        ]
      },
      {
        titulo: 'Indicadores',
        puntos: [
          'Tiempo liberable al año: minutos ahorrados por ejecución por ejecuciones al año. Las ejecuciones salen del volumen o, si no hay, de la frecuencia.',
          'Dónde están las causas, sistemas y señales de alerta que se repiten entre procesos, y herramientas de IA propuestas.',
          'Pasa el ratón por las barras para ver el detalle. Son estimaciones de la IA.'
        ]
      },
      {
        titulo: 'Acciones y comparación',
        puntos: [
          '«Acciones en toda la organización» lista lo que hay que hacer ya, las mejoras rápidas y los casos de IA de todos los procesos.',
          'Marca entre dos y cuatro procesos en la tabla y pulsa «Comparar» para verlos lado a lado.',
          'Haz clic en un proceso para abrirlo.'
        ]
      },
      {
        titulo: 'Publicar un análisis',
        puntos: [
          'Dentro de tu análisis, activa «Publicar en la biblioteca».',
          'El resto de usuarios lo verá y podrá editarlo o duplicarlo en sus análisis. Solo tú puedes retirarlo; borrarlo, tú o un administrador de la empresa.',
          'Si abres uno de otra persona, «Duplicar en mis análisis» crea una copia tuya para adaptarla sin tocar el original.'
        ]
      }
    ]
  },

  modulo: {
    titulo: 'Solo una parte del análisis',
    resumen: 'Para cuando solo necesitas una parte del análisis, sin los seis pasos.',
    bloques: [
      {
        titulo: 'Las cuatro opciones',
        puntos: [
          'Documentar un proceso: convierte tu explicación en el proceso tal como se hace hoy.',
          'Analizar un problema: separa el síntoma de la causa y ordena las acciones por impacto.',
          'Optimizar un proceso: revisa tiempos, pasos manuales y cuellos de botella, y propone el proceso mejorado.',
          'Checklist de control: crea una checklist objetiva (sí / no) para comprobar si un proceso se cumple.'
        ]
      },
      {
        titulo: 'Cómo se usan',
        puntos: [
          'Pulsa «Nueva consulta», rellena el formulario y pide el resultado a la IA.',
          'En «Documentar un proceso» también puedes subir un documento o hacer la entrevista guiada para rellenar el formulario.',
          'La lista guarda tus consultas anteriores de esa opción.',
          'Si el problema es grande o afecta a varias áreas, mejor un análisis completo.'
        ]
      }
    ]
  },

  consulta: {
    titulo: 'Consulta de una parte del análisis',
    resumen: 'Rellena el formulario y la IA devuelve el resultado de esta parte del análisis.',
    bloques: [
      {
        titulo: 'Cómo funciona',
        puntos: [
          'Completa los campos obligatorios y pulsa el botón de la IA. Puede tardar hasta un minuto.',
          'Corrige cualquier texto del resultado con el lápiz.',
          'Si cambias los datos después de generar el resultado, verás un aviso: pulsa «Volver a generar» para que lo tenga en cuenta.',
          '«Exportar Word» descarga el resultado con el formato corporativo.'
        ]
      }
    ]
  },

  contexto: {
    titulo: 'Contexto de la compañía',
    resumen: 'Lo que la IA sabe de la empresa. Se envía en todos los análisis, junto con lo que escribes en cada uno.',
    bloques: [
      {
        titulo: 'Qué es',
        puntos: [
          'La descripción de la empresa que usa la IA: estructura, áreas de negocio, funciones, sistemas, rasgos que limitan los cambios y glosario.',
          'Gracias a él, los resultados hablan de esta empresa y no de una genérica. Si algo falta o está mal, la IA lo arrastra a todos los análisis.',
          'Usa el índice de la izquierda para ir a una sección. «Descargar .md» guarda el contexto completo en un archivo de texto.'
        ]
      },
      {
        titulo: 'Quién lo edita',
        puntos: [
          'Cada empresa tiene el suyo: lo ve cualquier persona de la empresa. Solo sus administradores pueden editarlo: para ellos aparece el botón «Editar». Los administradores se gestionan en «Usuarios», en el menú.',
          'Se edita por secciones: texto con vista previa, o tablas en las que se añaden, quitan y reordenan filas.',
          'Al guardar hay que escribir un comentario breve del cambio. Se aplica desde el siguiente análisis, como mucho en un minuto.',
          'Si otra persona ha guardado mientras editabas, se avisa y no se pisa su cambio: carga la versión nueva y vuelve a aplicar el tuyo.',
          'No incluyas datos personales ni información confidencial: lo que escribas lo usa la IA en todos los análisis.'
        ]
      },
      {
        titulo: 'Empezar el contexto',
        puntos: [
          'Si la empresa aún no tiene contexto, su administrador puede empezar con la plantilla: secciones con preguntas (a qué se dedica, cómo se organiza, áreas, sistemas, clientes, normas, glosario) que se sustituyen por las respuestas.',
          '«Importar .md» carga un documento que ya tengas en Markdown: cada título «## » es una sección y cada tabla, una sección de tabla. Se revisa en el editor y no se guarda nada hasta pulsar «Guardar».',
          'Las listas de los formularios y las herramientas de IA aprobadas no van aquí, sino en «Configuración».'
        ]
      },
      {
        titulo: 'Historial',
        puntos: [
          'Cada vez que se guarda se crea una versión nueva. El historial no se borra nunca.',
          'Al abrir una versión se ven las secciones que cambian respecto a la vigente.',
          '«Restaurar esta versión» crea una versión nueva con aquel contenido, así que siempre se puede volver atrás.'
        ]
      },
      {
        titulo: 'Proponer un cambio',
        puntos: [
          'Si ves algo que falta o está mal, pulsa «Proponer un cambio» en esa sección y explícalo.',
          'Los administradores ven las propuestas pendientes en «Propuestas», las aplican en el contexto y las marcan como aplicadas o descartadas.'
        ]
      },
      {
        titulo: 'Límite de tamaño',
        puntos: [
          'El contador muestra los caracteres y los tokens aproximados que ocupa el contexto en cada llamada a la IA.',
          'Se pone en ámbar a partir del 80 % del límite. Si lo supera, no se puede guardar hasta acortarlo.',
          'Un contexto concreto funciona mejor que uno largo: mejor pocas líneas claras que párrafos generales.'
        ]
      }
    ]
  },

  configuracion: {
    titulo: 'Configuración de la empresa',
    resumen: 'Las listas de los formularios y lo que la IA tiene siempre presente de tu empresa. La cambian sus administradores.',
    bloques: [
      {
        titulo: 'Qué se configura',
        puntos: [
          'Quién es la empresa, en una frase, y de quién depende (grupo, matriz o sede regional). Si depende de alguien, aparece en los formularios («¿Lo condiciona alguna norma de …?») y en las mejoras («Requiere …»).',
          'Las herramientas de IA aprobadas: la IA las propone como «aprobadas» y cualquier otra como «requiere aprobación».',
          'Las listas de los formularios: áreas, funciones, países, sistemas y herramientas disponibles. «Otra» se añade sola.',
          'La razón social, la dirección y la web que salen en el documento Word.'
        ]
      },
      {
        titulo: 'Configuración y contexto',
        puntos: [
          'Aquí van datos cortos y listas. Cómo funciona la empresa por dentro (organización, procesos, sistemas, normas) va en «Contexto de la compañía», que la IA lee entero en cada análisis.',
          'Los cambios se aplican a los análisis que se lancen después. Los ya hechos conservan lo que se eligió.',
          '«Restablecer» vuelve a la configuración inicial de la empresa. Una etiqueta «Propio de la empresa» marca lo que se ha cambiado.'
        ]
      }
    ]
  },

  usuarios: {
    titulo: 'Usuarios',
    resumen: 'Quién está en tu empresa y con qué papel. Esta pantalla solo la ven sus administradores.',
    bloques: [
      {
        titulo: 'Usuarios y administradores',
        puntos: [
          'Un usuario hace sus análisis, ve la biblioteca y el contexto de la empresa y propone cambios.',
          'Un administrador, además, edita el contexto de la compañía, resuelve las propuestas, ve, edita y borra todos los análisis de la empresa («Toda la empresa», en Mis análisis) y gestiona esta lista. Publicar un análisis o retirarlo de la biblioteca sigue siendo cosa de su autor.',
          'Cada empresa tiene sus propios usuarios y administradores: serlo en una no da acceso a otra.'
        ]
      },
      {
        titulo: 'Invitar a alguien',
        puntos: [
          'Escribe su correo y, si quieres, su nombre; elige el papel y pulsa «Invitar».',
          'Si aún no tiene cuenta, le llega un correo de Nagare para elegir su contraseña y entra directamente en tu empresa.',
          'Si ya tiene cuenta (por ejemplo, un consultor que trabaja con otra empresa), se la añade al momento: verá tu empresa en «Cambiar de empresa».'
        ]
      },
      {
        titulo: 'Cambiar el papel o sacar a alguien',
        puntos: [
          'Cambia el papel en el desplegable de su fila.',
          '«Sacar» le quita el acceso a la empresa. No borra su cuenta ni sus análisis, que se quedan en la empresa.',
          'No puedes cambiar tu propio papel ni sacarte a ti mismo: pídeselo a otro administrador. Y siempre tiene que quedar al menos uno.',
          'Los cambios pueden tardar unos minutos en notarse en la sesión de la otra persona: que recargue la página.'
        ]
      }
    ]
  },

  empresas: {
    titulo: 'Empresas',
    resumen: 'Las empresas que usan Nagare y las solicitudes de acceso. Solo para superadministradores.',
    bloques: [
      {
        titulo: 'Empresas',
        puntos: [
          '«Nueva empresa» la crea con su nombre y un identificador (no se puede cambiar después). Si indicas el correo de su primer administrador, se le invita y él invita al resto.',
          'El icono de persona añade a alguien a una empresa sin entrar en ella. El de la flecha entra en la empresa y abre sus «Usuarios».',
          'Desactivar una empresa impide entrar en ella, pero no borra nada: se puede volver a activar.',
          'Como superadministrador entras en cualquier empresa como administrador.'
        ]
      },
      {
        titulo: 'Ficha: consumo de IA, límite y perfil',
        puntos: [
          'El nombre de la empresa, la columna «IA este mes» o el icono del velocímetro abren su ficha.',
          'Consumo: coste estimado, llamadas y tokens del mes; los últimos 6 meses; por persona y por paso, y las últimas llamadas. Arriba se elige el mes. El coste se calcula con los precios de lista; la factura real está en AWS.',
          'Límite mensual: al llegar, la IA deja de responder en esa empresa hasta el mes siguiente y sus usuarios ven un aviso. Vacío, sin límite.',
          'Perfil de inferencia: con él, las llamadas de la empresa llevan su etiqueta en AWS y su gasto sale separado en la factura (Cost Explorer). Si se cambia el modelo de Nagare, hay que volver a crearlo.'
        ]
      },
      {
        titulo: 'Poner en marcha una empresa nueva',
        puntos: [
          'Su administrador ve en Inicio «Pon en marcha»: revisar la configuración, escribir el contexto (con la plantilla o importando un .md) e invitar a su equipo. Cuando está en marcha pasa a llamarse «Tu empresa» y sigue ahí, con el estado de cada parte y el acceso para editarla.',
          'Hasta que tenga contexto, la IA analiza cada proceso solo con el nombre de la empresa y lo que escribe el usuario.'
        ]
      },
      {
        titulo: 'Solicitudes de acceso',
        puntos: [
          'Son las personas que han pulsado «Solicitar acceso» en la web y aún no están en ninguna empresa. Se ve la empresa que indicaron.',
          'Elige su empresa y su papel y pulsa el visto para darles acceso; quedan aprobadas.',
          'La cruz rechaza la solicitud y borra la cuenta, que no tiene nada. Podrán volver a pedir acceso.'
        ]
      }
    ]
  }

}

// Temas generales: aparecen en el manual y al final del panel de ayuda.
export const GENERALES = {
  'primeros-pasos': {
    titulo: 'Primeros pasos',
    resumen: 'Cómo sacar partido a la herramienta la primera vez.',
    bloques: [
      {
        titulo: 'En cinco minutos',
        puntos: [
          'Entra con tu cuenta en «Entrar». Si aún no tienes, lo normal es que el administrador de tu empresa te invite: te llega un correo para elegir la contraseña. También puedes pulsar «Solicitar acceso», confirmar tu correo y esperar a que te demos acceso a tu empresa.',
          'Pulsa «Ver un ejemplo» en el inicio y recorre los seis pasos para ver qué devuelve la IA en cada uno.',
          'Elige un proceso tuyo que te quite tiempo cada semana y crea un «Nuevo análisis».',
          'Si ya tienes el proceso escrito, en el paso 1 pulsa «Subir un documento»; si no, «Entrevista guiada».',
          'Calcula una tarde para un análisis completo: la mayor parte es contar el proceso y revisar lo que propone la IA.'
        ]
      },
      {
        titulo: 'Cómo avanza un análisis',
        puntos: [
          'En cada paso rellenas un formulario, la IA genera un resultado y tú lo revisas y lo apruebas.',
          'Un paso solo se puede generar cuando los anteriores que necesita están aprobados. El motivo aparece junto al botón.',
          'Si cambias algo de un paso anterior, los resultados que dependen de él se marcan como «Desactualizado». Vuelve a generarlos o apruébalos igualmente si el cambio no les afecta.'
        ]
      }
    ]
  },
  'ia-datos': {
    titulo: 'IA y protección de datos',
    resumen: 'Qué hace la IA con lo que escribes y qué no debes incluir.',
    bloques: [
      {
        titulo: 'Qué no escribir',
        puntos: [
          'Datos personales de clientes o empleados.',
          'Información confidencial que no deba salir del área.',
          'Usa roles («responsable comercial»), no nombres.'
        ]
      },
      {
        titulo: 'Cómo trabaja la IA',
        puntos: [
          'Usa Claude en AWS Bedrock (UE) desde el servidor. Las credenciales nunca llegan al navegador.',
          'Conoce el contexto de tu empresa: cómo se organiza, sus áreas, sus sistemas y sus normas, tal como están descritos en «Contexto de la compañía».',
          'Puedes consultar todo lo que sabe de la empresa en «Contexto de la compañía», en el menú lateral. Si ves algo que falta o está mal, propón el cambio desde allí.',
          'Las cifras (tiempos, ahorro, horas al año) son estimaciones. Revísalas antes de presentarlas.',
          'La IA propone; las decisiones sobre precios, descuentos y compromisos con clientes o con el grupo siempre las toma una persona.'
        ]
      }
    ]
  },
  preguntas: {
    titulo: 'Preguntas frecuentes',
    resumen: 'Problemas habituales y cómo resolverlos.',
    bloques: [
      {
        titulo: 'El botón de la IA está desactivado',
        puntos: ['Pasa el ratón por encima: indica si faltan campos obligatorios o qué paso anterior tienes que aprobar.']
      },
      {
        titulo: 'La IA tarda o da un error',
        puntos: ['Puede tardar hasta un minuto. Si falla, vuelve a intentarlo; lo que habías escrito no se pierde.']
      },
      {
        titulo: 'Alguien ha cambiado mi análisis publicado',
        puntos: ['Los análisis publicados los puede editar cualquier usuario. Bajo el título verás quién hizo la última edición. Si no quieres cambios, retira la publicación.']
      },
      {
        titulo: 'El resultado no se parece a mi proceso',
        puntos: ['Corrige los textos con el lápiz, o vuelve al formulario con «Ver o editar datos», añade lo que falta y pulsa «Volver a generar».']
      },
      {
        titulo: 'Cambiar el aspecto',
        puntos: ['En el pie del menú lateral, pulsa tu usuario y elige «Apariencia»: oscuro, claro o informe ejecutivo.']
      }
    ]
  }
}

// Orden del manual
export const MANUAL = [
  { id: 'primeros-pasos', tema: GENERALES['primeros-pasos'] },
  { id: 'inicio', tema: TEMAS.inicio },
  { id: 'expedientes', tema: TEMAS.expedientes },
  ...[0, 1, 2, 3, 4, 5].map(n => ({ id: `paso-${n}`, tema: TEMAS[`paso-${n}`] })),
  { id: 'biblioteca', tema: TEMAS.biblioteca },
  { id: 'modulo', tema: TEMAS.modulo },
  { id: 'consulta', tema: TEMAS.consulta },
  { id: 'contexto', tema: TEMAS.contexto },
  { id: 'usuarios', tema: TEMAS.usuarios },
  { id: 'configuracion', tema: TEMAS.configuracion },
  { id: 'empresas', tema: TEMAS.empresas },
  { id: 'ia-datos', tema: GENERALES['ia-datos'] },
  { id: 'preguntas', tema: GENERALES.preguntas }
]

// Tema de ayuda según la ruta actual
export function temaDeRuta(pathname, search) {
  if (pathname === '/inicio') return 'inicio'
  if (pathname === '/expedientes') return 'expedientes'
  if (pathname.startsWith('/expedientes/')) {
    const n = Math.min(5, Math.max(0, Number(new URLSearchParams(search).get('paso') ?? 0) || 0))
    return `paso-${n}`
  }
  if (pathname.startsWith('/biblioteca')) return 'biblioteca'
  if (pathname.startsWith('/herramientas/')) return 'modulo'
  if (pathname.startsWith('/consultas/')) return 'consulta'
  if (pathname === '/contexto') return 'contexto'
  if (pathname === '/usuarios' || pathname === '/administradores') return 'usuarios'
  if (pathname === '/empresas') return 'empresas'
  if (pathname === '/configuracion') return 'configuracion'
  return 'primeros-pasos'
}
