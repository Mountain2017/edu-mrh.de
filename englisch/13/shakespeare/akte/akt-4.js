/* The Wooden O – Akt 4 „Who Knows What?“ (1601). Format der Schritte: siehe Kopf von wo-kern.js; neu: a = Beiseite-Text (nur mit der Fähigkeit „Aside“) */
(function () {
    'use strict';
    const WO = window.WO;
    Object.assign(WO.AKTE.find(a => a.id === 'a4'), { da: true, start: 'a4-offer' });

    // ------------------------------------------------------------------ Das Angebot
    WO.szene('a4-offer', { akt: 'a4', name: 'Forty shillings', ort: 'tiring', schritte: [
        { titel: 'Act IV', sub: 'Who Knows What?' }, { titel: 'February 1601', sub: 'The Globe, a Thursday' },
        { leute: [{ id: 'me', x: 700, von: 420 }, { id: 'armin', x: 960, um: true }] },
        { n: 'The Globe is nearly two years old. It creaks, it leaks, and it is the best theatre in the world. Will Kempe has gone. He has danced from London to Norwich, all by himself. The new clown is very small and very quiet.' },
        { s: 'armin', t: 'Robert Armin. I’m the one who isn’t Kempe. People are disappointed for about ten minutes. Then they laugh, and then they suddenly stop laughing. That’s the part I like.' },
        { leute: [{ id: 'me', x: 620 }, { id: 'armin', x: 480 }, { id: 'phillips', x: 860, von: 1300 }, { id: 'percy', x: 1060, von: 1500, um: true }] },
        { n: 'Augustine Phillips comes in. He looks after the money. Behind him there is a gentleman who does not look at the costumes, the crowns or the people. Only at the doors.' },
        { s: 'percy', t: 'We would like a play on Saturday. An old one. *King Richard the Second*. With the scene in which he gives away his crown.' },
        { s: 'phillips', m: 'skeptisch', t: 'That one? It is so old and so long out of use that we shall have small company at it, sir. Or none.' },
        { s: 'percy', t: 'Forty shillings more than your ordinary.' },
        { n: 'Forty shillings. Two pounds. And at the door, half in the shadow, stands a second gentleman, with very long hair. You know that hair. The Earl of Southampton sees you, and looks at the floor.' },
        { wahl: [
            { t: '“Take it. Forty shillings are forty shillings.”', do: { company: 1, flag: 'vierzig' }, dann: [{ s: 'phillips', m: 'froh', t: 'You should look after the money, too.' }] },
            { t: '“Ask them why *this* play, and why *this* Saturday.”', do: { will: 1, company: -1, flag: 'gefragt' }, dann: [{ s: 'percy', m: 'skeptisch', t: 'Because we like history. Is there a problem?' }, { n: 'It is suddenly very quiet in the tiring-house. Phillips holds out his hand for the money, quickly, before there *is* a problem.' }] },
            { t: '“Don’t do it. Something smells.”', do: { crown: 1, flag: 'gewarnt' }, dann: [{ s: 'phillips', m: 'sorge', t: 'It always smells in here. That’s the bear grease.' }, { n: 'But he doesn’t laugh. He takes the money as if it were hot.' }] }] },
        { leute: [{ id: 'me', x: 660 }, { id: 'will', x: 900, um: true }, { id: 'phillips', x: 1080, um: true }] },
        { s: 'will', m: 'skeptisch', t: 'Richard? I wrote that six years ago. A bad king with beautiful sentences. Who could be afraid of an old play?' },
        { q: 'For God’s sake let us sit upon the ground\nAnd tell sad stories of the death of kings—\nHow some have been [[deposed|removed from the throne]], some [[slain|killed]] in war,\nSome haunted by the ghosts they have deposed,\nSome poisoned by their wives, some sleeping killed,\nAll murdered.', by: 'Richard II, act 3, scene 2' },
        { n: 'The Queen is sixty-seven years old. She has no children. It is a crime to ask in public who will come after her.' },
        { buch: ['essex', 'richard2', 'armin', 'phillips'] }, { zu: 'a4-levels' }] });

    // ------------------------------------------------------------------ Ebenen
    WO.szene('a4-levels', { akt: 'a4', name: 'The Mousetrap', ort: 'tiring', schritte: [
        { leute: [{ id: 'me', x: 680 }, { id: 'will', x: 930, um: true }] },
        { s: 'will', t: 'Forget the old one. I need your head for the new one. *Hamlet*.' },
        { s: 'will', t: 'A prince. His father is dead, and his uncle Claudius is sitting on the throne, with the prince’s mother. One night the father’s ghost appears and says: it was murder. He poured poison into my ear while I was asleep.' },
        { wahl: [
            { t: '“Then the prince kills him. End of play.”', dann: [{ s: 'will', m: 'froh', t: 'That’s how Kyd would have done it, God rest him. Mine *thinks*. What if the ghost is lying? What if it’s the devil? He needs proof.' }] },
            { t: '“Can you believe a ghost?”', do: { will: 1 }, dann: [{ s: 'will', m: 'froh', t: 'That’s *his* question! What if it’s the devil? He needs proof. And he has an idea that only a person could have who loves the theatre.' }] }] },
        { q: 'I have heard\nThat guilty creatures sitting at a play,\nHave by the very [[cunning|skill]] of the scene,\nBeen struck so to the soul that [[presently|at once]]\nThey have proclaim’d their [[malefactions|crimes]]. […]\nThe play’s the thing\nWherein I’ll catch the [[conscience|the voice inside you that says: that was wrong]] of the King.', by: 'Hamlet, act 2, scene 2' },
        { s: 'will', t: 'Some travelling actors come to the castle. He asks them to play a murder just like that one, in front of his uncle. He calls it *The Mousetrap*. And then he watches the King’s face.' },
        { ort: 'ebenen', bild: { ebene: null, licht: 1 } },
        { s: 'will', m: 'sorge', t: 'But I’m getting lost in my own scene. *Everyone* is watching *someone*. And everybody knows something different. Make me a map: who knows what?' },
        { spiel: 'wissen' },
        { s: 'will', m: 'staunt', t: 'So the one who knows most isn’t even on the stage. It’s the boy with the nuts in the third row.' },
        { n: 'The actors begin. On the little stage a king goes to sleep in a garden. On the big stage another king stops smiling.' },
        { spiel: 'doppel' },
        { kann: 'aside' }, { notiz: 'levels', buch: ['levels', 'hamlet'] }, { notiz: 'irony', buch: 'mousetrap' },
        { frage: 'levels', t: 'You know two plays within plays now. In the *Dream* the court laughs about Pyramus and Thisbe. In *Hamlet* the King shouts for light and runs away. Why does the same trick work so differently? One to three sentences.', hilfe: ['In the Dream the spectators feel …', 'Claudius sees … on the little stage', 'The difference is that he …'] },
        { karte: 'hamlet' }, { zu: 'a4-saturday' }] });

    // ------------------------------------------------------------------ Samstag
    const haus = (id, x, y, name, schritte, wenn) => ({ id, x, y, name, schritte, wenn });
    WO.szene('a4-saturday', { akt: 'a4', name: 'The old play', ort: 'playhouse', schritte: [
        { bild: { fahne: 'globe', publikum: { y: .55, g: .6, l: 1 }, laune: { y: 4, g: 4, l: 4 } } },
        { titel: 'Saturday', sub: '7 February 1601, King Richard the Second' },
        { n: 'The house is half empty, as Phillips said. But the lords’ room is full. Eleven gentlemen, and not one of them has brought a cushion. Something is wrong. And since yesterday you have an ear for what people *don’t* say.' },
        { gang: { still: true, start: 900, text: 'Listen to them. Tap “Aside” to hear what they would never say aloud.', punkte: [
            haus('y', 900, 500, 'Down in the yard', [{ s: 'tom', als: 'Tom, who sells nails', t: 'Remember me? I used to buy nails. I sell them now. Boring old play, but a good crown.', a: 'Who are those men at the doors? They have swords under their cloaks. *In a theatre.*' }]),
            haus('g', 560, 300, 'Up in the gallery', [{ wenn: 'brot', dann: [{ s: 'alden', m: 'froh', t: 'The bread! It’s you! You threw it like a soldier. I’ve told that story a hundred times.', a: 'Go home early tomorrow, child. My husband has been told to keep the shop closed on Sunday. Nobody wants to tell me why.' }], sonst: [{ s: 'alden', t: 'I have seen this one before. He cries a lot, for a king.', a: 'My husband has been told to keep the shop closed tomorrow. Nobody wants to tell me why.' }] }]),
            haus('l', 900, 190, 'The lords’ room', [{ s: 'percy', m: 'froh', t: 'A most … *educational* play, don’t you think?', a: 'I’m not watching the stage. I’m watching the yard. If they cheer when the king loses his crown, we ride tomorrow.' }]),
            haus('b', 480, 420, 'Bess, at the door', [{ s: 'bess', m: 'froh', t: 'Surprised? I hold the box now. The same box! I’m so honest that it hurts.', a: 'Eleven gentlemen have paid for half the house. Nobody pays for half a house unless he wants to *use* it.' }], 'bess'),
            { id: 'buehne', x: 900, y: 420, name: 'Back to the stage', ende: true, schritte: [
                { n: 'Burbage is standing in the middle of the stage, with the crown in his hands. It is so quiet that you can hear the flag.' },
                { q: 'Now mark me how I will undo myself:\nI give this heavy weight from off my head,\nAnd this [[unwieldy|heavy, difficult to hold]] [[sceptre|the staff of a king]] from my hand,\nThe pride of kingly [[sway|power]] from out my heart;\nWith mine own tears I wash away my [[balm|the holy oil from his coronation]],\nWith mine own hands I give away my crown.', by: 'Richard II, act 4, scene 1. In the first printed editions this scene was missing.' },
                { n: 'Nobody cheers. Down in the yard a man takes off his cap. Up in the lords’ room eleven gentlemen look at each other.' },
                { wahl: [
                    { t: 'Whisper to Phillips: “We were not the play. The *audience* was the play.”', do: { will: 1, flag: 'verstanden' }, dann: [{ s: 'phillips', m: 'sorge', t: 'I don’t understand.', a: 'I understand exactly. I have understood since Thursday. I have a wife and five children.' }] },
                    { t: 'Say nothing. Count the money.', do: { company: 1 }, dann: [{ s: 'phillips', t: 'Forty shillings. Correct.', a: 'If somebody asks me about today, what on earth am I going to say?' }] }] },
                { karte: 'richard' }, { zu: 'a4-sunday' }] }] } }] });

    // ------------------------------------------------------------------ Sonntag
    WO.szene('a4-sunday', { akt: 'a4', name: 'Two hundred men', ort: 'paulswinter', schritte: [
        { titel: 'Sunday', sub: '8 February 1601, St Paul’s' },
        { leute: [{ id: 'me', x: 760, von: 600 }] },
        { n: 'You hear them before you see them. Two hundred men with swords, and in front the Earl of Essex, the most popular man in England, bareheaded. He shouts that there is a plot against his life. *For the Queen! For the Queen!* He thinks that all London will come out and follow him.' },
        { n: 'All London closes its windows.' },
        { leute: [{ id: 'me', x: 760 }, { id: 'earl', x: 1010, von: 1500, um: true }] },
        { s: 'earl', m: 'laut', t: 'You! I know you, the one with the “and yet”! Come with us! Tomorrow everything will be different!', a: 'Please come. Please. Not one door has opened. Not *one*.' },
        { wahl: [
            { t: '“My lord, go home. There is still time.”', do: { crown: 1, will: 1, flag: 'heim' }, dann: [{ s: 'earl', m: 'traurig', t: 'Time? No. That was yesterday, in your theatre.', a: 'I should have gone hunting.' }] },
            { t: 'Walk with them for ten steps.', do: { crown: -3, crowd: 1, flag: 'zehnSchritte' }, dann: [{ n: 'Ten steps. You can feel how good it is to walk in the middle of a street with two hundred people. Then somebody looks out of a window and writes something down.' }] },
            { t: 'Step back into a doorway.', do: { crown: 1 }, dann: [{ n: 'He looks at you for one more second. Then he pulls his hat down and runs after the others.' }] }] },
        { leute: [{ id: 'me', x: 760 }] },
        { n: 'By the evening it is over. Essex burns his letters and gives up his sword. He will lose his head. Southampton is sentenced to death too, and then, perhaps because he is so young and his mother writes such letters, he is locked up in the Tower instead. He has a cat there. There is a painting of the two of them.' },
        { n: 'And then somebody in the Queen’s Council asks a question: *what was that play, on Saturday?*' },
        { zu: 'a4-exam' }] });

    // ------------------------------------------------------------------ Verhör
    WO.szene('a4-exam', { akt: 'a4', name: 'The examination', ort: 'kanzlei', schritte: [
        { titel: '18 February 1601', sub: 'Before the Lord Chief Justice' },
        { leute: [{ id: 'phillips', x: 620, von: 300 }, { id: 'popham', x: 900, um: true }] },
        { n: 'They have sent for one of the players. It is Phillips. And for the next few minutes **you are Augustine Phillips**. You have a wife, five children, and a company of sixteen people who are waiting for you by the river. One wrong sentence, and there is no more Globe.' },
        { rolle: 'phillips', bild: {} }, { spiel: 'verhoer' }, { rolle: null, bild: {} },
        { wenn: s => s.flags['spiel:verhoer'] < 1, dann: [{ n: 'You are taken to a small room without a window. After an hour the door opens again. “His lordship would like to hear it once more.”' }, { zu: 'a4-exam' }] },
        { q: 'This [[examinant|the person who is being questioned: Phillips]] and his friends were determined to have played some other play, holding that play of King Richard to be so old and so long out of use as that they should have small or no company at it. But at their request [they] were content to play it the Saturday, and had their forty shillings more than their ordinary for it.', by: 'Augustine Phillips under oath, 18 February 1601 (spelling modernised, abridged)' },
        { ort: 'tiring', leute: [{ id: 'me', x: 660 }, { id: 'phillips', x: 860, um: true }, { id: 'will', x: 1060, um: true }] },
        { s: 'phillips', m: 'froh', t: 'They let me go. They let us *all* go. And now listen to this: next Tuesday we have to play at court. For the Queen. The evening before Essex loses his head.', a: 'My hands have not stopped shaking for two days.' },
        { s: 'will', m: 'skeptisch', t: 'Then we’ll play something with a lot of music.', a: 'She wants us to know that she knows. And she wants *him* to know that she is laughing tonight.' },
        { karte: 'exam' }, { notiz: 'power', buch: ['elizabeth', 'tilney'] }, { zu: 'a4-strangers' }] });

    // ------------------------------------------------------------------ Sir Thomas More
    WO.szene('a4-strangers', { akt: 'a4', name: 'The strangers’ case', ort: 'kanzlei', schritte: [
        { titel: 'A play that nobody played', sub: 'The office of the censor' },
        { leute: [{ id: 'me', x: 560, von: 300 }, { id: 'will', x: 700, von: 400 }, { id: 'tilney', x: 920, um: true }] },
        { n: 'Edmund Tilney, Master of the Revels. No play is performed in London without his signature. In front of him there is a pile of paper in five different handwritings: *Sir Thomas More*. Several writers have worked on it, and Will has been asked to repair a scene.' },
        { s: 'tilney', t: 'It begins with a riot. Londoners who want to throw the foreigners out of the city. Do you know what is going on out there? I can’t have a riot on the stage.', a: 'I’m old, I love the theatre, and I don’t want to see any of you hang. Write it so that I can say yes.' },
        { q: 'Leave out the [[insurrection|rebellion, riot]] wholly and the cause thereof, and begin with Sir Thomas More at the Mayor’s [[sessions|court meeting]] […] and not otherwise, at your own [[perils|risk]].', by: 'Edmund Tilney, note on the manuscript of Sir Thomas More (spelling modernised, abridged)' },
        { wenn: s => s.herkunft === 'stranger', dann: [{ n: 'You read the first pages over Will’s shoulder. The people in the play say exactly what the people in your street said, when you were small. Word for word. Nobody had to invent anything.' }, { s: 'will', t: 'You’ve heard that before.', a: 'I shouldn’t have let you read it without warning you.' }] },
        { s: 'will', t: 'He wants the riot out. I’d rather leave it in, and put *one man* in front of it. No soldiers. Only words.' },
        { s: 'will', t: 'Stand up there. You are Thomas More. It’s the first of May 1517, and all these people want blood. You can’t beat them. You have to make them *see* something.' },
        { ort: 'aufruhr', bild: { wut: 8 } }, { spiel: 'menge' },
        { q: 'You’ll put down strangers,\nKill them, cut their throats, possess their houses […]\nWhat country, by the nature of your error,\nShould give you harbour? […]\nWhy, you must needs be strangers […]\nWhat would you think\nTo be thus used? this is the strangers’ case;\nAnd this your [[mountanish|like a mountain: huge, wild. Some read “momtanish”, like Mahomet. Nobody is sure: the handwriting is difficult.]] [[inhumanity|cruelty]].', by: 'Sir Thomas More, act 2, scene 4: probably written by Shakespeare (abridged, spelling modernised)' },
        { n: 'The people in the play put down their stones. “Faith, he says true: let’s do as we may be done to.” In real life the play was never allowed on the stage. The paper lay in a drawer for more than two hundred years.' },
        { frage: 'strangers', t: 'Choose one line from this speech that you would send to somebody today. To whom, and why does it still work (or why doesn’t it)?', hilfe: ['I would send “…” to …', 'It still works because he doesn’t … but …', 'It might not work today, as …'] },
        { karte: 'more' }, { notiz: 'strangers', buch: ['moretext', 'strangers'] }, { zu: 'a4-ghost' }] });

    // ------------------------------------------------------------------ Der Geist
    const frag = (id, name, schritte) => ({ id, name, schritte });
    WO.szene('a4-ghost', { akt: 'a4', name: 'Remember me', ort: 'tiring', schritte: [
        { titel: 'September 1601', sub: 'Behind the stage of the Globe, during the play' },
        { leute: [{ id: 'geist', x: 930, um: true }, { id: 'me', x: 700 }] },
        { n: 'On stage Burbage is being Hamlet, and nobody is cracking nuts. Back here Will sits on a chest in white armour, with flour in his face. He plays the Ghost. It is a small part. A dead father who asks his son for something.' },
        { n: 'Will’s own father was buried on the eighth of September. He came back from Stratford three days ago, and said that he would like to play tonight.' },
        { gespraech: 2, n: 'He has ten minutes until his next entrance. You can ask him **two** things.', punkte: [
            frag('vater', 'What was it like, at home?', [{ s: 'geist', t: 'He was as light as a boy. My mother had put his good gloves next to him.', a: 'I bought him a coat of arms. I should have come for Christmas.' }, { s: 'geist', m: 'traurig', t: 'He never saw a single one of my plays. He once asked me if they *paid*.' }, { do: { will: 1 } }]),
            frag('name', 'Hamlet. Hamnet. Is that a coincidence?', [{ s: 'geist', m: 'skeptisch', t: 'There was an old play with that name long before me. Kyd’s, perhaps. A Danish prince. I didn’t invent it.', a: 'In our church they write it both ways. Hamnet, Hamlet. It’s the same name. I have to hear it every afternoon at two.' }, { do: { will: 2 } }]),
            frag('geist', 'Why do you play the Ghost, of all people?', [{ s: 'geist', t: 'It’s the only part in which a father can talk to his son once more.', a: 'In the play it’s the father who is dead. I turned it round. Otherwise I couldn’t say the lines.' }, { do: { will: 2 } }]),
            frag('angst', 'After Essex: are you still not afraid?', [{ s: 'geist', t: 'I set it in Denmark, didn’t I?', a: 'A king who has murdered a king. A state full of spies. And every afternoon two thousand people understand me perfectly, and nobody can prove it.' }])] },
        { ton: 'trompete' }, { n: 'The trumpet. He stands up, and something happens with his shoulders. A moment ago he was a tired man of thirty-seven. Now he is somebody who has come from very far away.' },
        { ort: 'playhouse', bild: { fahne: 'globe', publikum: { y: 1, g: 1, l: 1 }, laune: { y: 6, g: 6, l: 6 }, buehne: [{ id: 'geist', x: 540 }, { id: 'hamlet', x: 660, um: true, laune: 'staunt' }] } },
        { q: 'Thus was I, sleeping, by a brother’s hand,\nOf life, of crown, of queen at once [[dispatch’d|robbed]] […]\nAdieu, adieu, adieu. Remember me.', by: 'The Ghost, Hamlet, act 1, scene 5' },
        { frage: 'remember', t: '**Remember me.** Write down one sentence that somebody once said to *you* and that you have never forgotten. Who said it, and why has it stayed? (Only you can read it.)', hilfe: ['“…”, said …', 'It has stayed with me because …'] },
        { karte: 'ghost' }, { n: 'Two thousand people are looking at a man covered in flour, and they believe every word. They know that he is an actor. Only you know how much of it isn’t acting.' },
        { do: { will: 1 } }, { ende: 'a4' }] });
})();
