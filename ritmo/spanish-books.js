(function(root){
 'use strict';
 const books=[
 {id:'book-1',level:0,title:'Un día nuevo',subtitle:'Um dia novo · leitura inicial',glossary:[['ventana','janela'],['despacio','devagar'],['cuaderno','caderno']],text:`Me llamo Daniel. Vivo en una ciudad pequeña. Mi casa está cerca de un parque. Cada mañana abro la ventana y miro los árboles. Hoy el cielo está azul.

A las siete preparo un café. Mi hermana entra en la cocina.
—Buenos días, Daniel. ¿Cómo estás?
—Estoy bien. Hoy quiero aprender algo nuevo.
—¿Qué quieres aprender?
—Español. Solo un poco cada día.

Después del desayuno, camino al parque. Veo a una mujer con un perro. Ella sonríe y dice: «Hola». Yo también digo: «Hola». Es una palabra pequeña, pero abre una conversación.

En casa, escribo tres palabras en un cuaderno: hola, gracias, mañana. Las leo despacio. Después cierro el cuaderno. No sé todo, pero ya sé un poco más que ayer.

Por la noche, mi hermana pregunta:
—¿Has aprendido algo?
—Sí. Una palabra puede ser el principio de un día diferente.`,question:'O que Daniel decide aprender?',options:['Español, un poco cada día.','A conducir un autobús.','A cocinar para un restaurante.'],answer:0},
 {id:'book-2',level:1,title:'El café de la esquina',subtitle:'O café da esquina · situações do cotidiano',glossary:[['esquina','esquina'],['taza','xícara'],['la cuenta','a conta']],text:`Lucía trabaja cerca de una estación. Todos los viernes recibe su sueldo y organiza los gastos de la semana. Primero separa el dinero del alquiler. Después piensa en la comida y en el transporte.

Esta mañana entra en el café de la esquina. Tiene veinte minutos antes del trabajo.
—Buenos días. Quisiera un café con leche y una tostada, por favor.
—Claro. ¿Quieres sentarte junto a la ventana?
—Sí, gracias.

Mientras espera, abre su cuaderno. Escribe una lista corta: trabajar, comprar fruta, estudiar quince minutos. No quiere llenar el día de obligaciones imposibles. Quiere cumplir tres cosas importantes.

El camarero deja la taza sobre la mesa. Lucía bebe despacio y escucha una conversación en español. Entiende algunas palabras. Antes no entendía ninguna.

—La cuenta, por favor.
Paga y sale. En la puerta descubre que ha olvidado el paraguas. El camarero corre detrás de ella.
—¡Tu paraguas!
—Muchas gracias. Hoy parece que voy a necesitarlo.

Empieza a llover. Lucía abre el paraguas y camina hacia la estación. El día no es perfecto, pero está preparada para vivirlo.`,question:'Por que Lucía escolhe uma lista curta?',options:['Quiere cumplir pocas cosas importantes.','No tiene ninguna responsabilidad.','Ha perdido su cuaderno.'],answer:0},
 {id:'book-3',level:2,title:'La primera conversación',subtitle:'A primeira conversa · passado e planos',glossary:[['equivocarse','cometer um erro'],['billete','passagem / bilhete'],['orgulloso','orgulhoso']],text:`El año pasado, Mateo viajó solo por primera vez. Había estudiado español durante varios meses, pero todavía tenía miedo de hablar. En su habitación entendía los ejercicios; en la estación, las palabras parecían correr demasiado deprisa.

Necesitaba un billete para el tren de las nueve. Se acercó a la ventanilla y preparó una frase. Cuando llegó su turno, olvidó la mitad.
—Quiero... un billete... para mañana.
La empleada esperó con paciencia.
—¿A qué ciudad?
Mateo respondió y luego pidió que repitiera el precio. No fue una conversación elegante, pero consiguió comprar el billete correcto.

Más tarde llamó a su hermano.
—Me he equivocado varias veces.
—¿Y has comprado el billete?
—Sí.
—Entonces has hablado de verdad.

Aquella noche Mateo escribió lo que había aprendido. Antes pensaba que debía hablar perfectamente para empezar. Ahora comprendía que tenía que empezar para mejorar.

La próxima semana va a viajar otra vez. Llevará una pequeña lista de expresiones, pero no intentará memorizar cada conversación. Quiere escuchar, preguntar y dejar espacio para lo inesperado. Todavía siente nervios. También se siente orgulloso.`,question:'O que muda no pensamento de Mateo?',options:['Entiende que practicar también incluye equivocarse.','Decide no volver a viajar.','Cree que ya domina todo el idioma.'],answer:0},
 {id:'book-4',level:3,title:'El plan que sí cabía',subtitle:'O plano possível · decisões e argumentos',glossary:[['agotada','exausta'],['sin embargo','no entanto'],['sostener','manter / sustentar']],text:`Clara había diseñado una rutina perfecta. Entrenaría una hora, estudiaría dos idiomas y leería cincuenta páginas cada día. Además, cocinaría todas sus comidas y nunca llegaría tarde al trabajo. El lunes empezó con entusiasmo. El jueves estaba agotada.

Su amigo Andrés miró el calendario.
—Aquí no hay espacio para descansar.
—Si reduzco el plan, avanzaré menos.
—Tal vez avances más despacio. Sin embargo, podrás continuar.

Clara no estuvo de acuerdo al principio. Le parecía que descansar era una forma de perder. Pero revisó sus registros: durante tres semanas había cumplido mucho al principio y casi nada al final.

Decidió probar otro sistema. Estudiaría quince minutos al día y haría una lectura breve antes de dormir. Mantendría sus entrenamientos, pero dejaría una noche libre. Si un día tenía más energía, podría hacer algo extra sin convertirlo en una obligación.

Un mes después no había completado un proyecto espectacular. Había construido algo menos visible: una rutina que podía sostener. Leía con más facilidad y ya no abandonaba todo después de un día difícil.

Comprendió que un plan no demuestra su valor por lo exigente que parece, sino por lo útil que resulta en la vida real. La disciplina también consiste en ajustar una estrategia cuando los datos muestran que no funciona.`,question:'Qual é a ideia central?',options:['Um plano sustentável pode funcionar melhor que um plano excessivo.','Toda rotina deve ser igual para todas as pessoas.','Descansar impede qualquer progresso.'],answer:0},
 {id:'book-5',level:4,title:'Si tuviera más tiempo',subtitle:'Se eu tivesse mais tempo · hipóteses e escolhas',glossary:[['aplazar','adiar'],['mientras tanto','enquanto isso'],['renunciar','renunciar / abrir mão']],text:`«Si tuviera más tiempo, escribiría», repetía Inés. Guardaba ideas en el teléfono y compraba cuadernos que rara vez abría. Esperaba una semana tranquila, una habitación silenciosa y una versión de sí misma que nunca estuviera cansada.

Una tarde encontró una carta de su abuela. La letra era irregular y algunas palabras estaban tachadas. Aun así, la carta transmitía algo que ningún mensaje perfecto había logrado: una presencia real.

Inés se preguntó cuánto había aplazado por exigir condiciones ideales. No se trataba de negar sus responsabilidades. Tenía un trabajo difícil y cuidaba de su familia. Sin embargo, había confundido no poder hacerlo todo con no poder hacer nada.

Decidió escribir un párrafo cada noche. Ojalá pudiera dedicarle más tiempo, pensó, pero mientras tanto podía empezar. No todos los párrafos eran buenos. Algunos solo describían el cansancio del día. Los guardó también.

Al cabo de unos meses leyó las primeras páginas. Si hubiera esperado a sentirse preparada, no habría escrito ninguna. El cuaderno no resolvía todos sus problemas, pero le devolvía una parte de su voz.

Comprendió que elegir una pequeña acción no significa renunciar a una gran aspiración. A veces es la única manera de darle una forma concreta. El futuro no necesitaba una promesa más: necesitaba una página.`,question:'Que contraste o texto apresenta?',options:['Esperar condições ideais versus começar com uma ação possível.','Escrever à mão versus nunca usar tecnologia.','Ter responsabilidades versus não sentir cansaço.'],answer:0},
 {id:'book-6',level:5,title:'Lo que muestran los números',subtitle:'O que os números mostram · leitura crítica',glossary:[['sesgo','viés'],['a raíz de','em consequência de'],['matizar','qualificar / acrescentar nuances']],text:`Cuando el equipo presentó los resultados, la primera diapositiva parecía incuestionable: las personas que habían utilizado la aplicación registraban más actividades que las demás. Algunos propusieron anunciar que la herramienta transformaba cualquier rutina. Elena pidió revisar la conclusión.

Los datos mostraban una asociación, explicó, pero no demostraban por sí solos una relación causal. Tal vez quienes ya estaban más motivados fueran también quienes más usaban la aplicación. Además, el estudio solo incluía a personas que habían continuado durante un mes; quienes habían abandonado no figuraban en el resumen.

Su observación no pretendía desacreditar el proyecto. Por el contrario, buscaba evitar una promesa que la evidencia todavía no permitía sostener. Una herramienta puede resultar útil sin ser una solución universal.

A raíz de la conversación, el equipo modificó el informe. Diferenció los hechos observados de las interpretaciones y propuso comparar grupos con características semejantes. También decidió escuchar a quienes habían dejado de usar el sistema.

La nueva presentación era menos contundente, pero más honesta. En lugar de afirmar que el éxito estaba garantizado, describía qué había mejorado, para quién y con qué limitaciones.

Elena concluyó que matizar una afirmación no siempre la debilita. En ocasiones la hace más valiosa: permite saber hasta dónde llega el conocimiento y dónde empieza la incertidumbre. Tomar decisiones exige números, pero también preguntas sobre la manera en que esos números se obtuvieron.`,question:'Por que Elena questiona a conclusão inicial?',options:['Associação e seleção dos participantes limitam a conclusão causal.','Todos os números são necessariamente falsos.','Ela acredita que nenhum aplicativo pode ser útil.'],answer:0}
 ];
 if(typeof module==='object'&&module.exports)module.exports=books;else root.RitmoSpanishBooks=books;
})(typeof window==='object'?window:globalThis);
