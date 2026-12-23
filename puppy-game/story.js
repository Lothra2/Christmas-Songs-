/* story.js: the tale of the North Star, its chapters, daily missions, and every line the narrator says.
   tools/voice.py reads VOICE to record snd/es/*.mp3 and snd/en/*.mp3. */
(function () {
  'use strict';
  /* what counts as progress: icon, room to go to, text */
  window.EVENTS = {
    pet: { i: 'hand', r: 'living', t: ['Hazle cariñitos', 'Give cuddles'] },
    eat: { i: 'bowl', r: 'kitchen', t: ['Dale de comer', 'Serve a meal'] },
    cook: { i: 'pot', r: 'kitchen', t: ['Inventen un plato loco', 'Invent a crazy dish'] },
    create: { i: 'chefhat', r: 'kitchen', t: ['Inventa un plato nuevo', 'Create a new dish'] },
    vet: { i: 'steth', r: 'vet', t: ['Revisión con la doctora', 'Checkup with the doctor'] },
    poop: { i: 'bag', r: 'park', t: ['Recoge la popó del parque', 'Pick up the poop at the park'] },
    bath: { i: 'tub', r: 'bath', t: ['Dale un baño completo', 'Give a full bath'] },
    brush: { i: 'brush', r: 'salon', t: ['Cepíllalo hasta que brille', 'Brush until it shines'] },
    throw: { i: 'ball', r: 'park', t: ['Lánzale la pelota', 'Throw the ball'] },
    trick: { i: 'pose', r: 'living', t: ['Hagan un truco', 'Do a trick'] },
    sleep: { i: 'moon', r: 'bedroom', t: ['Que duerma una siesta', 'Take a nap'] },
    touch: { i: 'leaf', r: 'park', t: ['Toca cosas en el paseo', 'Tap things on a walk'] },
    home: { i: 'cups', r: 'living', t: ['Ganen un juego en casa', 'Win a game at home'] },
    buy: { i: 'shop', r: 'shop', t: ['Compra algo en la boutique', 'Buy something at the boutique'] },
    wear: { i: 'hat', r: 'salon', t: ['Ponle un accesorio', 'Try on an accessory'] },
    train: { i: 'flag', r: 'adv', t: ['Completa un entrenamiento', 'Finish a training'] },
    win: { i: 'trophy', r: 'adv', t: ['Gana un duelo', 'Win a duel'] },
  };
  window.CHAPTERS = [
    { t: ['Un amigo nuevo', 'A new friend'], m: [['pet', 1], ['eat', 1], ['bath', 1]], coins: 60 },
    { t: ['¡A jugar!', 'Playtime!'], m: [['trick', 2], ['throw', 2], ['home', 1]], coins: 80 },
    { t: ['Con mucho estilo', 'So stylish'], m: [['brush', 1], ['buy', 1], ['wear', 2]], coins: 100 },
    { t: ['El gran mundo', 'The big world'], m: [['touch', 4], ['train', 2], ['sleep', 1]], coins: 120 },
    { t: ['El poder de la amistad', 'The power of friendship'], m: [['win', 1], ['home', 2], ['cook', 2]], coins: 150 },
    { t: ['La noche de la Estrella', 'The night of the Star'], m: [['win', 3], ['train', 3], ['bath', 2]], coins: 300, gift: ['aura', 'north'] },
  ];
  window.DAILY = [['pet', 2], ['eat', 2], ['bath', 1], ['brush', 1], ['throw', 3], ['trick', 3], ['sleep', 1], ['touch', 4], ['home', 2], ['train', 1], ['win', 1], ['wear', 1], ['cook', 1], ['create', 1], ['create', 2], ['vet', 1], ['poop', 1]];
  window.VOICE = {
    intro1: ['En lo más alto del cielo vive la Estrella Polar. Cuando alguien cuida a un amigo con cariño, ella brilla y le regala un deseo.', 'High up in the sky lives the North Star. When someone cares for a friend with love, she shines and grants a wish.'],
    intro2: ['Una noche, un viento travieso le hizo cosquillas en la nariz. La Estrella estornudó, y se rompió en seis chispas brillantes.', 'One night, a cheeky wind tickled her nose. The Star sneezed, and broke into six bright sparks.'],
    intro3: ['Las chispas cayeron sobre Villa Patitas. Solo las puede encontrar un cachorro valiente, junto a alguien de gran corazón.', 'The sparks fell over Pawsville. Only a brave puppy can find them, together with someone with a big heart.'],
    intro4: ['¿Y sabes qué? Ese alguien eres tú.', 'And guess what? That someone is you.'],
    ch1: ['Capítulo uno. Un amigo nuevo. Dale mimos, comida y un buen baño. El cariño hace brillar la primera chispa.', 'Chapter one. A new friend. Give cuddles, food and a good bath. Love makes the first spark glow.'],
    ch2: ['Capítulo dos. ¡A jugar! La segunda chispa solo aparece cuando escucha risas.', 'Chapter two. Playtime! The second spark only shows up when it hears laughter.'],
    ch3: ['Capítulo tres. Con mucho estilo. La tercera chispa se escondió en la boutique, entre lazos y sombreros.', 'Chapter three. So stylish! The third spark is hiding at the boutique, among bows and hats.'],
    ch4: ['Capítulo cuatro. El gran mundo. La cuarta chispa salió de paseo. ¡Vamos a buscarla!', 'Chapter four. The big world. The fourth spark went out for a walk. Let us go find it!'],
    ch5: ['Capítulo cinco. El poder de la amistad. La quinta chispa la guarda un rival. Juega limpio y te la dará.', 'Chapter five. The power of friendship. A rival is keeping the fifth spark. Play fair and it will be yours.'],
    ch6: ['Capítulo seis. La noche de la Estrella. Falta una sola chispa, y toda la villa está mirando el cielo.', 'Chapter six. The night of the Star. Only one spark is missing, and the whole village is watching the sky.'],
    spark: ['¡Encontraste una chispa de la Estrella!', 'You found a spark of the Star!'],
    ending: ['¡Lo lograste! La Estrella Polar vuelve a brillar. Y su luz va a acompañar a tu perrito para siempre.', 'You did it! The North Star is shining again. And her light will stay with your puppy forever.'],
    who: ['¿Quién va a jugar hoy?', 'Who is playing today?'], avatar: ['Crea tu personaje. Puedes cambiar todo.', 'Create your character. You can change everything.'],
    adopt: ['Elige a tu perrito. ¡Te está esperando!', 'Choose your puppy. They are waiting for you!'],
    n_food: ['¡Hora de comer! Tu perrito tiene hambre.', 'Time to eat! Your puppy is hungry.'], n_clean: ['Tu perrito quiere un baño con mucha espuma.', 'Your puppy wants a bath with lots of foam.'],
    n_energy: ['Tu perrito tiene sueñito. Llévalo a la cama.', 'Your puppy is sleepy. Take them to bed.'], n_fun: ['¡Tu perrito quiere jugar contigo!', 'Your puppy wants to play with you!'], n_love: ['Tu perrito quiere cariñitos.', 'Your puppy wants cuddles.'],
    r_living: ['Acarícialo con tu dedo. ¡Le encanta!', 'Pet your puppy with your finger. They love it!'], r_kitchen: ['Elige una comida y cae en su plato.', 'Pick a food and it drops into the bowl.'],
    r_bath: ['Frota el jabón por todo su cuerpo. ¡Haz mucha espuma!', 'Rub the soap all over. Make lots of foam!'], r_bath1: ['¡Cuánta espuma! Ahora quítala con la ducha.', 'So much foam! Now wash it off with the shower.'],
    r_bath2: ['¡Cuidado, se va a sacudir! Ahora sécalo con la toalla.', 'Watch out, here comes the shake! Now dry them with the towel.'], r_bath3: ['¡Quedó brillando! Y huele a flores.', 'Sparkling clean! And smells like flowers.'],
    r_salon: ['Cepíllalo, o ponle algo de tu ropero.', 'Brush your puppy, or try something from your wardrobe.'], r_park: ['Toca el suelo para lanzar la pelota.', 'Tap the ground to throw the ball.'], r_bedroom: ['Apaga la luz y a dormir.', 'Turn off the light and good night.'],
    shop: ['¡Hola! Aquí hay sorpresas para tu perrito.', 'Hello! There are surprises for your puppy here.'], gift: ['¡Tienes un regalo! Tócalo para abrirlo.', 'You have a present! Tap it to open it.'], level: ['¡Subieron de nivel!', 'You leveled up!'], mission: ['¡Misión cumplida!', 'Mission complete!'],
    g_cups: ['Mira bien la galleta. ¿En cuál vaso quedó?', 'Watch the treat closely. Which cup is it under?'], g_catch: ['Toca la galleta cuando esté en el círculo para que la atrape.', 'Tap when the treat is inside the circle so your puppy can catch it.'],
    g_simon: ['Mira lo que hace, y repítelo en orden.', 'Watch the moves, then repeat them in order.'], g_hide: ['¡Se escondió! Busca dónde se mueve algo.', 'They are hiding! Look for something that moves.'],
    g_race: ['Desliza el dedo para esquivar. Hacia arriba para saltar.', 'Swipe to dodge. Swipe up to jump.'], g_tug: ['Toca cuando la patita esté en lo verde.', 'Tap when the paw is on green.'], g_rain: ['Arrastra a tu perrito y atrapa las estrellas.', 'Drag your puppy and catch the stars.'], g_battle: ['Elige un poder, y toca cuando los círculos se junten.', 'Choose a power, and tap when the circles meet.'],
    cook: ['¡Cocina loca! Echa tres ingredientes en la olla y revuelve muy rápido.', 'Crazy kitchen! Drop three things in the pot, and stir really fast.'], cook2: ['¡Receta nueva! ¿Qué le va a pasar a tu perrito?', 'A new recipe! What will happen to your puppy?'],
    p1: ['¡Muy bien!', 'Well done!'], p2: ['¡Increíble!', 'Amazing!'], p3: ['¡Qué gran equipo!', 'What a great team!'], p4: ['¡Casi! Otra vez.', 'So close! Try again.'],
    r_vet: ['Ella es la doctora Lupita. Va a cuidar mucho a tu perrito.', 'This is Doctor Lupita. She will take great care of your puppy.'], sick: ['Tu perrito no se siente bien. ¡Vamos con la doctora!', "Your puppy doesn't feel well. Let's go see the doctor!"],
    vet1: ['Primero, el termómetro. Ponlo en su boquita.', 'First, the thermometer. Put it in the mouth.'], vet2: ['Ahora busca su corazón. ¿Lo escuchas?', 'Now find the heart. Can you hear it?'], vet3: ['¡Magia! Con los rayos equis vemos por dentro.', 'Magic! With the x-ray we can see inside.'],
    cured: ['¡Ya está curado! Fue muy valiente.', 'All better now! What a brave puppy.'], healthy: ['¡Está sanísimo! Lo cuidas muy bien.', 'Healthy as can be! You take such good care.'],
    g_chef: ['Eres el chef. Elige una forma, échale lo que quieras, y ponle un nombre.', 'You are the chef. Pick a shape, add anything you like, and give it a name.'], yuck: ['¡Guácala! Ese plato no le gustó.', "Yuck! Your puppy didn't like that one."], yum: ['¡Le encantó! ¡Eres un gran chef!', 'Your puppy loved it! You are a great chef!'],
    toxic: ['¡Cuidado! Eso le hace daño a los perritos de verdad.', 'Careful! That food can hurt real dogs.'], poop: ['¡Ups! Hizo popó. Toca para recogerla, y el parque queda limpio.', 'Oops! Poop! Tap to pick it up, and keep the park clean.'],
    bye: ['Tu perrito te quiere mucho.', 'Your puppy loves you very much.'],
  };
})();
