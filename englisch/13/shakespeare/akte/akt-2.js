/* The Wooden O – Akt 2 „Plague“ (1593–94). Format der Schritte: siehe Kopf von wo-kern.js */
(function () {
    'use strict';
    const WO = window.WO;
    Object.assign(WO.AKTE.find(a => a.id === 'a2'), { da: true, start: 'a2-street' });

    // ------------------------------------------------------------------ Die Straße
    WO.szene('a2-street', { akt: 'a2', name: 'The closed street', ort: 'pest', schritte: [
        { titel: 'Act II', sub: 'Plague' }, { titel: 'February 1593', sub: 'Blackfriars, inside the city' },
        { leute: [{ id: 'me', x: 260, von: 60 }] }, { ton: 'glocke' },
        { n: 'In January the playhouses opened for four weeks. Now they are closed again. A thousand people die in a bad week. Grass is growing between the stones, because nobody walks on them.' },
        { n: 'You have {pennies} in your pocket, no work, and a message from Will: *Come to Field’s print shop. I have an idea. Bring your good manners.*' },
        { buch: 'plague' },
        { gang: { start: 260, text: 'The print shop is at the end of the street. Walk there, and keep your eyes open.', punkte: [
            { id: 'alden', x: 400, name: 'A voice from above', schritte: [
                { s: 'alden', m: 'sorge', t: 'You! From the Rose! Don’t come closer. Our maid had the fever, so they have locked us in. All of us. Forty days.' },
                { n: 'Mistress Alden is leaning out of a window on the first floor. On the door below her there is a cross, and a piece of wood is nailed over it.' },
                { wahl: [
                    { t: 'Buy a loaf at the corner and throw it up to her. (1 penny)', wenn: s => s.d > 0, do: { d: -1, crowd: 2, flag: 'brot' }, dann: [{ s: 'alden', m: 'froh', t: 'Bread! And you throw like a soldier. … Talk to me for a minute. I have not heard a new sentence for eleven days.' }, { n: 'You tell her the whole last scene of the Talbot play. She says the lines with you, quietly, up there in her window.' }] },
                    { t: '“What can I do for you?”', do: { crowd: 1 }, dann: [{ s: 'alden', t: 'Tell me a story. Any story. … No? Then go, child. And don’t touch the door.' }] },
                    { t: 'Walk faster.', do: { crowd: -1 }, dann: [{ n: 'She calls something after you. It sounds like your name. She has never asked for it.' }] }] }] },
            { id: 'searcher', x: 800, name: 'A woman with a white stick', wer: 'searcher', schritte: [
                { s: 'searcher', t: 'Keep away from the stick. I look at the dead, and I tell the clerk what they died of. Fourpence a body. Every week he adds them up.' },
                { wahl: [{ t: '“And if the number is too high?”', dann: [{ s: 'searcher', m: 'skeptisch', t: 'Thirty a week, and they close your playhouse. We had thirty before breakfast.' }] }, { t: '“Are you not afraid?”', do: { crowd: 1 }, dann: [{ s: 'searcher', t: 'I am old and I am poor. They don’t give this work to people they would miss.' }] }] }] },
            { id: 'bess', x: 1230, name: 'Bess', wer: 'bess', wenn: 'bess', seite: true, schritte: [
                { s: 'bess', m: 'froh', t: 'Rosemary! Keeps off the plague! One penny! … Oh. It’s you. For you it’s just rosemary.' },
                { wahl: [{ t: '“You are selling people soup herbs against the plague?”', dann: [{ s: 'bess', m: 'skeptisch', t: 'The doctors sell them powdered unicorn. Mine at least smells nice.' }] }, { t: 'Buy some anyway. (1 penny)', wenn: s => s.d > 0, do: { d: -1, crowd: 1, flag: 'rosmarin' }, dann: [{ s: 'bess', m: 'froh', t: 'Put it under your nose when you pass a door with a cross. It doesn’t help. But you breathe slower.' }] }] }] },
            { id: 'field', x: 1900, name: 'R. Field, printer', ende: true, schritte: [{ karte: 'plague93' }, { zu: 'a2-print' }] }] } }] });

    // ------------------------------------------------------------------ Druckerei
    WO.szene('a2-print', { akt: 'a2', name: 'The print shop', ort: 'druckerei', schritte: [
        { leute: [{ id: 'me', x: 640, von: 380 }, { id: 'field', x: 860, um: true }, { id: 'will', x: 1040, um: true }] },
        { n: 'It smells of ink and wet paper. The man with the black fingers is Richard Field. He and Will grew up a few streets apart, and their fathers once did business with each other.' },
        { s: 'field', t: 'Stratford’s only two exports to London: a printer and a poet. I hope that one of us can live from it.' },
        { s: 'will', m: 'froh', t: 'If I can’t write for two thousand people, I’ll write for *one*. Here. Almost twelve hundred lines. The goddess of love wants a beautiful boy. The boy wants to go hunting.' },
        { s: 'field', t: 'It is very good and slightly indecent. It will sell. But a poem needs a *name* on page one, and I don’t mean his. A patron.' },
        { s: 'will', t: 'Henry Wriothesley, Earl of Southampton. Nineteen, rich, clever, and everyone wants something from him.' },
        { wahl: [
            { t: '“Then go and ask him.”', dann: [{ s: 'will', m: 'skeptisch', t: 'I am a *player*. They would let me in through the kitchen. But you look almost respectable, if the light is behind you.' }] },
            { t: '“What do you want from him?”', do: { will: 1 }, dann: [{ s: 'will', m: 'sorge', t: 'Money. No: time. With a patron I can write a year without counting candles. I have three children who eat arithmetic.' }] }] },
        { s: 'will', t: 'Go and prepare the ground. Say something nice to him. You’ve heard how it’s done.' },
        { buch: ['field', 'southampton', 'venus'] }, { zu: 'a2-gallery' }] });

    // ------------------------------------------------------------------ Erster Besuch: scheitert
    WO.szene('a2-gallery', { akt: 'a2', name: 'Southampton House', ort: 'galerie', schritte: [
        { leute: [{ id: 'me', x: 620, von: 320 }, { id: 'earl', x: 920, um: true }] },
        { n: 'You have never stood on a floor that was cleaner than your face. At the end of the gallery a young man with very long hair is looking at a painting of himself.' },
        { s: 'earl', m: 'skeptisch', t: 'You have one minute. You come from a poet. They all come from a poet.' },
        { wahl: [
            { t: '“My lord, your eyes are two stars.”', dann: [{ s: 'earl', m: 'skeptisch', t: 'That is the fifth pair of stars today. I could light the gallery with them.' }] },
            { t: '“My lord, your hair is pure gold.”', dann: [{ s: 'earl', m: 'skeptisch', t: 'Gold. Good. Then cut some off and pay yourself. … No? It’s only *hair*? What a pity.' }] },
            { t: '“My lord, your skin is whiter than snow.”', dann: [{ s: 'earl', m: 'skeptisch', t: 'I had a fever last week, thank you for noticing.' }] }] },
        { s: 'earl', t: 'Do you know what is wrong with all of you? You haven’t looked at me. You’ve looked into a *book*. Good day.' },
        { leute: [{ id: 'me', x: 760 }, { id: 'emilia', x: 1010, von: 1400, um: true }] },
        { n: 'The door closes behind him. Somebody in the window laughs, not unkindly.' },
        { s: 'emilia', m: 'froh', t: 'Four minutes! The last one only got two. I’m Emilia. I make the music here when they run out of compliments.' },
        { wahl: [
            { t: '“What did I do wrong?”', do: { crowd: 1 }, dann: [{ s: 'emilia', t: 'Everybody here learns love from Petrarch. An Italian, two hundred and fifty years ago. He was a genius. But since then his poor Laura has been used by every man who owns a pen.' }] },
            { t: '“Do poets write such things about you, too?”', do: { crowd: 1 }, dann: [{ s: 'emilia', m: 'skeptisch', t: 'Oh yes. I’ve been a star, a goddess and an iceberg. It’s strange: so many men describe a woman, and not one of them has ever asked her a question.' }] }] },
        { gang: { still: true, start: 900, text: 'Emilia is tuning her lute. Do you have a moment?', punkte: [
            { id: 'em', x: 1010, y: 200, name: 'Ask Emilia about herself', seite: true, schritte: [
                { s: 'emilia', m: 'staunt', t: 'A question! … My father played for the Queen. He came from Venice. I can read Latin and play four instruments. And since last autumn I’m married to a man who can spend money in five languages.' },
                { s: 'emilia', t: 'One day I will write a book. Not *about* women: *by* one. With my name on it. I already know what Eve is going to say to Adam.' },
                { q: 'Then let us have our liberty again,\nAnd challenge to yourselves no [[sovereignty|power to rule over others]];\nYou came not in the world without our pain,\nMake that a [[bar|barrier]] against your cruelty.', by: 'Aemilia Lanyer, Salve Deus Rex Judaeorum, 1611 (spelling modernised): women speaking to men' },
                { wahl: [{ t: '“When will you write it?”', do: { crowd: 1 }, dann: [{ s: 'emilia', t: 'When I am old enough not to care. Give me eighteen years.' }] }, { t: '“Will anyone print that?”', dann: [{ s: 'emilia', m: 'froh', t: 'Somebody will. Printers are braver than poets. They have rent to pay.' }] }] },
                { notiz: 'lanier', buch: ['lanier', 'eve'] }] },
            { id: 'raus', x: 640, y: 300, name: 'Go back to the print shop', ende: true, schritte: [{ karte: 'southampton' }, { zu: 'a2-portrait' }] }] } }] });

    // ------------------------------------------------------------------ Die Porträtmaschine
    WO.szene('a2-portrait', { akt: 'a2', name: 'The portrait machine', ort: 'druckerei', schritte: [
        { leute: [{ id: 'me', x: 620, von: 380 }, { id: 'will', x: 840, um: true }, { id: 'field', x: 1020, um: true }] },
        { s: 'will', m: 'sorge', t: 'He threw you out? With *stars*? … Of course. I should have known.' },
        { s: 'field', t: 'I have a Petrarch here. And a man who paints signs for taverns owes me money. Shall we see what such a lady really looks like? Word for word?' },
        { buch: ['petrarch', 'laura'] },
        { ort: 'leinwand', bild: { gesicht: {} } }, { spiel: 'portrait' },
        { s: 'field', m: 'staunt', t: 'Good Lord. Cover it up. Somebody might fall in love with it.' },
        { s: 'will', m: 'froh', t: 'No. Leave it there. … Give me that pen.' },
        { n: 'He writes standing up, fast, and he is laughing. Every line takes something away from the picture.' },
        { spiel: 'sonett130' },
        { wahl: [
            { t: '“But that’s an insult!”', dann: [{ s: 'will', t: 'Is it? Read the last two lines again. Which lady would you rather have dinner with?' }] },
            { t: '“She’s real.”', do: { will: 1 }, dann: [{ s: 'will', m: 'froh', t: 'Yes. She has bad breath in the morning and she walks on the ground. And I’d walk to York for her.' }] },
            { t: '“Did you ever tell her this?”', do: { will: 1 }, dann: [{ s: 'will', m: 'skeptisch', t: 'Which “her”? … It’s a poem, {name}. Nobody in it has an address.' }] }] },
        { notiz: 'petrarch', buch: 'sonnet130' }, { zu: 'a2-turn' }] });

    // ------------------------------------------------------------------ Die Wende
    WO.szene('a2-turn', { akt: 'a2', name: 'The turn', ort: 'druckerei', schritte: [
        { leute: [{ id: 'me', x: 660 }, { id: 'will', x: 900, um: true }] },
        { s: 'will', t: 'A sonnet is a small room. Fourteen lines, ten syllables each. You can’t walk around much in there. But every good one has a *door*. The Italians call it *volta*, the turn.' },
        { s: 'will', t: 'You go in one direction, calmly, you take the reader by the hand. And then: *but*. *And yet*. Find the door for me.' },
        { spiel: 'volta' },
        { kann: 'turn' }, { notiz: 'sonnet', buch: ['sonnetform', 'sonnet18'] },
        { wahl: [
            { t: '“You could use that for talking, too.”', do: { will: 1 }, dann: [{ s: 'will', m: 'froh', t: 'You only notice now? First you give him what he expects. Then you open the door.' }] },
            { t: '“And why does it have to be *so* strict?”', dann: [{ s: 'will', t: 'Ever seen a river without banks? That’s a swamp. It needs the walls to become fast.' }] }] },
        { s: 'will', t: 'Back to the Earl. No stars this time.' }, { zu: 'a2-earl' }] });

    // ------------------------------------------------------------------ Zweiter Besuch
    WO.szene('a2-earl', { akt: 'a2', name: 'The Earl, again', ort: 'galerie', schritte: [
        { leute: [{ id: 'me', x: 640, von: 320 }, { id: 'earl', x: 920, um: true }] },
        { spiel: 'earl' },
        { wenn: s => s.flags['spiel:earl'] < 1, dann: [{ n: 'A servant shows you the stairs. “His lordship goes hunting tomorrow,” he whispers. “Come the day after. And don’t *flatter* him. Don’t lecture him either. Say yes – and then turn.”' }, { zu: 'a2-earl' }] },
        { s: 'earl', m: 'froh', t: 'Your poet may put my name on his first page. If the book is bad, I never met you.' },
        { do: { d: 24, crown: 2, will: 2 } },
        { n: 'A servant presses two shillings into your hand. Twenty-four pennies. It is more than you have ever held.' },
        { ort: 'druckerei', leute: [{ id: 'me', x: 640 }, { id: 'will', x: 860 }, { id: 'field', x: 1040, um: true }] },
        { q: 'Right Honourable, I know not how I shall [[offend|insult, annoy]] in dedicating my unpolished lines to your lordship […] only, if your honour seem but pleased, I account myself highly praised, and vow to take advantage of all idle hours, till I have honoured you with some [[graver labour|more serious work]]. But if the first [[heir|child]] of my [[invention|imagination]] prove [[deformed|ugly, badly made]], I shall be sorry it had so noble a godfather.', by: 'William Shakespeare, dedication of Venus and Adonis to the Earl of Southampton, 1593' },
        { s: 'field', m: 'froh', t: 'There it is. Look at the bottom of the page. That’s the first time anyone has ever *printed* your name under your own words.' },
        { n: 'Will looks at it for a long time. Then he licks his thumb and rubs a tiny spot of ink from the W.' },
        { karte: 'venus' }, { zu: 'a2-may' }] });

    // ------------------------------------------------------------------ Mai 1593
    WO.szene('a2-may', { akt: 'a2', name: 'May 1593', ort: 'river', schritte: [
        { titel: 'May 1593', sub: 'A jetty on the Thames, evening' },
        { leute: [{ id: 'me', x: 700, von: 480 }] },
        { n: 'The plague is still here, and now something else has come too. On the wall of the church of the Dutch refugees somebody has put up a long poem. It tells the strangers to leave London, or their throats will be cut. It is signed: *Tamburlaine*. That is the hero of a play by Christopher Marlowe.' },
        { wenn: s => s.herkunft === 'stranger', dann: [{ n: 'Your mother has read it. She folded your winter things into a bag and put it next to the door. “Only in case,” she said. She has done it before, in another city.' }] },
        { n: 'The Queen’s Council wants the man who wrote it. They search the rooms of writers. They found no poem at Thomas Kyd’s, but they found other papers, forbidden ones, about God. And then they used the *rack*, the machine that pulls a man’s arms out, until he said whose they were.' },
        { wenn: 'kyd', dann: [{ n: '*If they ever come for my papers …*, he said to you, that evening in the Elephant. And then he laughed it away.' }] },
        { leute: [{ id: 'me', x: 760 }, { id: 'marlowe', x: 1010, von: 1400, um: true }] },
        { s: 'marlowe', m: 'skeptisch', t: 'Don’t look so worried, it makes me nervous. Yes, they’ve arrested me. No, I’m not in prison. I have to show my face to the Council every day, like a schoolboy.' },
        { wahl: [
            { t: '“Kyd said the papers were yours.”', dann: [{ s: 'marlowe', m: 'traurig', t: 'Tom would say that the moon was mine, with his arms in that thing. I’m not angry with him. He has beautiful hands. *Had*.' }] },
            { t: '“Leave the country. Tonight.”', do: { crown: -1, crowd: 1 }, dann: [{ s: 'marlowe', t: 'I know the men who watch the harbours. I used to have a drink with them. That’s the trouble with my friends: I never know who they’re working for on that day.' }] },
            { t: '“The man in the grey cloak, in the Elephant …”', wenn: 'warnung', do: { will: 1 }, dann: [{ s: 'marlowe', m: 'skeptisch', t: 'Him? He’s invited me to dinner. In Deptford, on Wednesday. Good wine, a garden, old friends. … You don’t like the sound of it. Neither do I.' }] }] },
        { s: 'marlowe', t: 'I once wrote a man who sells his soul and has one hour left. People ask me who I was thinking of. Listen:' },
        { q: 'Now hast thou but one [[bare|only just]] hour to live,\nAnd then thou must be [[damn’d|sent to hell]] perpetually!\nStand still, you ever-moving spheres of heaven,\nThat time may [[cease|stop]], and midnight never come.', by: 'Christopher Marlowe, Doctor Faustus, last scene' },
        { s: 'marlowe', m: 'froh', t: 'Best thing I ever did. Tell Will he may steal it. He will anyway.' },
        { leute: [{ id: 'me', x: 760 }] },
        { n: 'He walks along the river, thin, elegant, not too fast. At the corner he turns round and lifts his hat. You will think about that hat very often.' },
        { notiz: 'marlowe', buch: 'faustus' }, { zu: 'a2-case' }] });

    // ------------------------------------------------------------------ Fallakte
    WO.szene('a2-case', { akt: 'a2', name: 'The Deptford file', ort: 'tavern', schritte: [
        { titel: 'June 1593', sub: 'The Elephant' },
        { leute: [{ id: 'me', x: 760, von: 500 }, { id: 'will', x: 960, um: true }] },
        { s: 'will', m: 'traurig', t: 'Kit is dead. On Wednesday, in Deptford. They say it was about a bill. A *bill*, {name}.' },
        { leute: [{ id: 'me', x: 760 }, { id: 'will', x: 940 }, { id: 'clerk', x: 1180, von: 1560, um: true }] },
        { s: 'clerk', m: 'sorge', t: 'I write for the coroner. I shouldn’t be here. I copied the report, and then I copied it again, for myself. I liked his plays. Read it, and then I never met you.' },
        { n: 'Six pieces of paper on a wet table. Every one of them is documented. What they mean together, nobody has been able to say for more than four hundred years. Now it is your turn.' },
        { spiel: 'fall' },
        { frage: 'case', t: 'Your verdict: how convincing is the official version? Give your **two strongest** reasons, and say how sure you are.', hilfe: ['The official version is (not) convincing because …', 'What makes me doubt it is …', 'However, we must not forget that …', 'I am fairly / not at all sure, since …'] },
        { karte: 'deptford' }, { notiz: 'sources' },
        { s: 'will', m: 'traurig', t: 'He was two months older than me. If *I* had died on Wednesday, do you know what would be left of me? A few battles, and a joke about a crow.' },
        { zu: 'a2-candle' }] });

    // ------------------------------------------------------------------ Kerzenlicht
    const frag = (id, name, schritte) => ({ id, name, schritte });
    WO.szene('a2-candle', { akt: 'a2', name: 'Who is it for?', ort: 'chamber', schritte: [
        { titel: 'Candlelight', sub: 'Will’s room, that night' },
        { leute: [{ id: 'will', x: 920 }, { id: 'me', x: 700 }] },
        { n: 'On the table there are fourteen lines, and another fourteen, and under the bed a whole box of them. He is not writing for the stage any more. He writes as if somebody were listening behind the wall.' },
        { gespraech: 3, n: 'You can ask him **three** things tonight.', punkte: [
            frag('wer', 'Who are all these sonnets for?', [{ s: 'will', m: 'skeptisch', t: 'Some are for a young man who should get married. Some are for a woman with black hair who should not be trusted. Some are for money.' }, { s: 'will', t: 'And all of them are for the same person: me, at three in the morning.' }]),
            frag('anne', 'Have you ever written one for Anne?', [{ s: 'will', m: 'froh', t: 'One. Long ago. It’s the worst of them. The lines are too short and the joke is terrible. I was about eighteen.' }, { q: '‘I hate’, from [[hate away|Say it aloud, quickly. Then say her name: Hathaway.]] she threw,\nAnd saved my life, saying ‘not you’.', by: 'Sonnet 145, last two lines' }, { n: '*Hate away*. Anne *Hathaway*. He goes red, and he is twenty-nine years old.' }, { do: { will: 2 } }, { buch: 'sonnet145' }]),
            frag('kit', 'Are you afraid, after Kit?', [{ s: 'will', t: 'He wrote as if nobody could touch him. I write as if somebody is always reading over my shoulder. It’s less brave. I have three children.' }, { s: 'will', m: 'traurig', t: 'From now on, when I want to say something dangerous, I’ll set it in Rome. Or in a wood.' }, { do: { will: 1 } }]),
            frag('weit', 'Is it hard to write about love, so far from home?', [{ s: 'will', t: 'It’s the only place where you can do it. When she’s in the next room, you talk about firewood.' }, { s: 'will', m: 'traurig', t: 'Hamnet can write now. He sent me a letter. Six words, and two of them are his name.' }, { do: { will: 1 } }])] },
        { s: 'will', t: 'Take a pen. Think of somebody or something you love, and *don’t* tell lies about it. No stars. Say what’s wrong with it. And then: turn.' },
        { frage: 'couplet', gross: true, t: 'Write your own **anti-compliment**, like Sonnet 130: two to four lines that seem to criticise (a person, your phone, your town, your bike …), then one or two lines that turn it into love. Rhyme only if you like.', hilfe: ['My … is nothing like …', 'I’ve seen …, but no such … in …', 'And yet …', 'But I would not give it for …'] },
        { s: 'will', m: 'froh', t: 'That’s true. One can hear it. Lies are always a little too smooth.' },
        { titel: 'June 1594', sub: 'A warm evening, a drum in the street' },
        { ton: 'trompete' },
        { n: 'More than a year later the crosses disappear from the doors. Somewhere a flag goes up on a round roof, and people stop in the street and look at it as if it were the first swallow.' },
        { s: 'will', m: 'froh', t: 'We’re starting again. Burbage, Kempe, Heminges and I. Eight of us share everything: costumes, plays, losses. *The Lord Chamberlain’s Men*. The Earl’s money is my share.' },
        { s: 'will', t: 'We need somebody who looks after the book. Somebody who knows all the words and keeps his mouth shut. Do you know anyone?' },
        { karte: 'sonnets' }, { do: { company: 2 } },
        { ende: 'a2' }] });
})();
