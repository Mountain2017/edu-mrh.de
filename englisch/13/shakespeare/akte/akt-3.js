/* The Wooden O – Akt 3 „Words Build the Stage“ (1596–99). Format der Schritte: siehe Kopf von wo-kern.js */
(function () {
    'use strict';
    const WO = window.WO, nacht = { dark: 1, stars: 1, moon: 1 };
    WO.AKTE.find(a => a.id === 'a3').da = true;

    // ------------------------------------------------------------------ Das Buch
    WO.szene('a3-book', { akt: 'a3', name: 'The book-keeper', ort: 'tiring', schritte: [
        { titel: 'Act III', sub: 'Words Build the Stage' },
        { n: 'Four years have passed. The plague came and went. Christopher Marlowe is dead, stabbed in a house in Deptford. Thomas Kyd is dead too. The players who are left have found each other again: since 1594 they are the *Lord Chamberlain’s Men*. Will owns a share. And you have a new job.' },
        { leute: [{ id: 'me', x: 720, von: 420 }, { id: 'burbage', x: 1000, um: true }] }, { buch: ['burbage', 'company', 'theatre'] },
        { s: 'burbage', m: 'laut', t: 'Book-keeper! Where is my book-keeper?' },
        { n: 'That is you. Shoreditch, the Theatre, spring 1596. Every play exists in exactly *one* complete copy, and you are holding it.' },
        { wahl: [
            { t: '“Why don’t you all get a copy?”', dann: [{ s: 'burbage', m: 'skeptisch', t: 'Do you know what paper costs? And what a rival company pays for a stolen play? No. Every man gets his own lines on a roll, and nothing else.' }] },
            { t: '“And if I lose it?”', do: { company: 1 }, dann: [{ s: 'burbage', t: 'Then I shall have to speak from memory, and you shall have to swim. Every man has only his own lines, on a roll. You have *everything*.' }] }] },
        { s: 'burbage', t: 'Your own lines, and the last three words of the man before you. The *cue*. Last month I lay dead on that stage for ten minutes because nobody had told me that I was going to be rescued.' },
        { notiz: 'cues', buch: 'cues' },
        { leute: [{ id: 'me', x: 640 }, { id: 'burbage', x: 820 }, { id: 'robin17', x: 1010, um: true }, { id: 'nat', x: 1170, von: 1500, um: true }] },
        { s: 'robin17', t: 'Good morning.' },
        { n: 'You know that face. You do not know that voice. It comes from the cellar.' },
        { s: 'robin17', m: 'froh', t: 'One morning the high note didn’t come. A goose came. I thought: that’s it, back to my father. But they kept me. I get beards now. This is Nat. He gets my dresses.' },
        { s: 'nat', m: 'sorge', t: 'I’m supposed to be the queen of the fairies. I’m from Cheapside.' },
        { leute: [{ id: 'me', x: 720 }, { id: 'burbage', x: 900, um: true }, { id: 'will', x: 1120, von: 1450, um: true }] },
        { s: 'will', t: 'It’s finished. Four lovers, some craftsmen, a quarrel among fairies. A wood near Athens. One night.' },
        { s: 'burbage', m: 'froh', t: 'Lovely. *Night*. “Ill met by moonlight” … ' },
        { s: 'burbage', m: 'wut', t: 'Will. We play at *two in the afternoon*. In *June*.' },
        { zu: 'a3-moon' }] });

    // ------------------------------------------------------------------ Der Mond aus Pappe
    const versuch = s => ['vMond', 'vMann', 'vZu'].filter(f => s.flags[f]).length;
    WO.szene('a3-moon', { akt: 'a3', name: 'How to hang a moon', ort: 'wortbuehne', schritte: [
        { bild: { wort: {}, buehne: [{ id: 'burbage', x: 780 }, { id: 'kempe', x: 1030, um: true }] } },
        { s: 'burbage', t: 'Look at this. Boards, two doors, one curtain, and the sun in my eyes. You’re the book-keeper. Make it night.' },
        { gang: { still: true, start: 900, text: 'How do you make it night at two in the afternoon? Try something.', punkte: [
            { id: 'mond', x: 1180, y: 110, name: 'Hang up a painted moon', schritte: [
                { do: { flag: 'vMond' } }, { ton: 'holz' }, { bild: { wort: { moon: 1 } } }, { n: 'The rope squeaks. In front of two thousand people in bright sunshine, a large yellow cheese comes slowly down.' }, { s: 'kempe', m: 'laut', t: 'It’s *smiling*! Why is it smiling?' }, { bild: { wort: {} } }] },
            { id: 'mann', x: 640, y: 250, name: 'Send in a man with a lantern', schritte: [
                { do: { flag: 'vMann' } }, { s: 'kempe', t: 'So a man walks in, with a lantern. And he says …?' }, { wahl: [{ t: '“He says: I am the moon.”' }, { t: '“He says nothing. He just shines.”' }] }, { s: 'kempe', m: 'froh', t: 'With a bush under his arm! And a *dog*! Will! Write this down! This is the stupidest thing I’ve ever heard, and I want to be in it!' }, { n: 'Will is already writing.' }] },
            { id: 'zu', x: 900, y: 320, name: 'Close everything and play in the dark', schritte: [
                { do: { flag: 'vZu' } }, { s: 'burbage', m: 'skeptisch', t: 'We close the doors. We close the windows. And then we close … the sky?' }, { n: 'You both look up. There is no roof over the yard. There never was.' }] },
            { id: 'will', x: 1180, y: 330, name: 'Ask Will', ende: true, schritte: [
                { bild: { wort: {}, buehne: [{ id: 'will', x: 780 }, { id: 'kempe', x: 1030, um: true }] } },
                { wenn: s => versuch(s) >= 2, dann: [{ s: 'will', m: 'froh', t: 'Thank you. You’ve all been wonderful. You have just written half of act three for me.' }], sonst: [{ s: 'will', m: 'froh', t: 'You want to *build* a night? Good. My craftsmen want that too.' }] },
                { q: 'But there is two hard things: that is, to bring the moonlight into a [[chamber|room]], for you know, Pyramus and Thisbe meet by moonlight. […] One must come in with a [[bush of thorns|the man in the moon was said to carry thorns, a lantern and a dog]] and a lantern, and say he comes to [[disfigure|he means “to figure”, to represent. Disfigure means to make ugly: both are true.]] or to present the person of Moonshine.', by: 'Peter Quince the carpenter, A Midsummer Night’s Dream, act 3, scene 1' },
                { s: 'will', t: 'They make the same mistake as you. They think the audience has only *eyes*. Come here. Read me one line, slowly. And this time watch what happens.' },
                { notiz: 'craftsmen', buch: ['dream', 'kempe'] }, { zu: 'a3-words' }] }] } }] });

    // ------------------------------------------------------------------ Wörter malen
    WO.szene('a3-words', { akt: 'a3', name: 'Paint it with words', ort: 'wortbuehne', schritte: [
        { bild: { wort: {}, buehne: [{ id: 'burbage', x: 900 }] } },
        { s: 'burbage', t: 'I’m standing in full sunshine, I’m the king of the fairies, and I have one line. Go on.' },
        { spiel: 'paint', runde: 'night' },
        { s: 'burbage', m: 'staunt', t: 'One word. It cost nothing. It weighs nothing. I can take it on tour in my *mouth*.' },
        { bild: { wort: nacht, buehne: [{ id: 'nat', x: 900 }] } },
        { s: 'nat', m: 'sorge', t: 'I have to lie down and sleep among flowers. Henry says the flowers are a brown blanket.' },
        { spiel: 'paint', runde: 'bank' },
        { s: 'nat', m: 'froh', t: 'I can *smell* it.' },
        { s: 'will', t: 'Now the weather. When the king and queen of the fairies quarrel, all of nature falls apart. And everyone in the yard will know what I mean. Look out of the door: it has been raining for two summers.' },
        { bild: { wort: {}, buehne: [] } }, { spiel: 'paint', runde: 'fog' },
        { wahl: [
            { t: 'You noticed something: “revenge”, “proud” … “The wind and the rivers behave like people.”', do: { will: 1 }, dann: [{ s: 'will', m: 'froh', t: 'Angry people. Give nature a bad character, and the audience is afraid of a *puddle*.' }] },
            { t: '“Why don’t you just say: the weather was bad?”', dann: [{ s: 'will', m: 'skeptisch', t: 'I could. Did you see anything, when you said that? No. But a river that is *proud*: you saw it stand up.' }] }] },
        { s: 'will', t: 'One more, for pleasure. From my other plays. Choose.' },
        { wahl: [
            { t: 'A morning that no one wants to see.', do: { flag: 'morgen' }, dann: [{ bild: { wort: { vorNacht: 1 }, buehne: [] } }, { spiel: 'paint', runde: 'dawn' }] },
            { t: 'A night that no one wants to be in.', do: { flag: 'wolf' }, dann: [{ bild: { wort: {}, buehne: [] } }, { spiel: 'paint', runde: 'horror' }] }] },
        { kann: 'paint' }, { notiz: 'words', buch: ['wordscenery', 'bankText', 'fogText'] }, { do: { will: 1, company: 1 } },
        { zu: 'a3-dream' }] });

    // ------------------------------------------------------------------ Die Vorstellung
    WO.szene('a3-dream', { akt: 'a3', name: 'The Dream, first afternoon', ort: 'playhouse', schritte: [
        { bild: { fahne: 'sonne', publikum: { y: 1, g: 1, l: 1 }, laune: { y: 6, g: 6, l: 6 } } },
        { titel: 'A Midsummer Night’s Dream', sub: 'The Theatre, two o’clock, not a cloud in the sky' },
        { ton: 'trompete' }, { n: 'You stand behind the curtain with the book. When a player forgets his words, you whisper. That is the last and most secret job of the book-keeper: you are the *prompter*. Today they forget a lot.' },
        { ort: 'wortbuehne' }, { spiel: 'prompt' },
        { wenn: s => s.flags['spiel:prompt'] < 1, dann: [{ s: 'burbage', m: 'sorge', t: 'They saw a blanket. They saw *boards*. We’ll do it again tomorrow, and you’ll whisper me something that I can stand in.' }, { zu: 'a3-dream' }] },
        { ort: 'tiring', leute: [{ id: 'me', x: 760 }, { id: 'will', x: 960, um: true }, { id: 'kempe', x: 1160, um: true }] },
        { s: 'will', m: 'froh', t: 'They’re in the wood. All two thousand of them. Don’t breathe.' },
        { s: 'kempe', m: 'sorge', t: 'Small thing. Act five. The craftsmen’s play. Henry, who plays Thisbe, has eaten oysters. He’s behind the barrel, and he won’t come out this week.' },
        { n: 'Everyone looks at the only person in the house who knows *all* the words.' },
        { wahl: [
            { t: '“Me? On the *stage*?”', dann: [{ s: 'kempe', m: 'froh', t: 'You play a bad actor who plays a woman. You can’t do it wrong. You can only do it *wrong enough*.' }] },
            { t: '“Give me the dress.”', do: { company: 1, will: 1 }, dann: [{ s: 'will', m: 'froh', t: 'I knew there was something wrong with you from the first day.' }] },
            { t: '“You know that I’m … not allowed to.”', wenn: s => s.herkunft === 'disguise', do: { will: 1 }, dann: [{ s: 'will', t: 'A girl who plays a boy who plays a man who plays a girl. If anyone finds you in there, they deserve a prize.' }] }] },
        { s: 'will', t: 'Here’s your part. Listen for your cues. And don’t speak too early: Kempe bites.' },
        { ort: 'playhouse' }, { bild: { fahne: 'sonne', publikum: { y: 1, g: 1, l: 1 }, laune: { y: 8, g: 8, l: 7 } } },
        { spiel: 'cue' },
        { ton: 'jubel' }, { bild: { laune: { y: 10, g: 10, l: 9 } } },
        { n: 'You have never heard two thousand people laugh *at* you before. It is the warmest thing in the world.' },
        { do: { crowd: 2, company: 1 } },
        { q: 'If we [[shadows|spirits; but “shadows” was also a word for actors]] have offended,\nThink but this, and all is [[mended|repaired]],\nThat you have but [[slumber’d|slept]] here\nWhile these visions did appear.', by: 'Puck, A Midsummer Night’s Dream, act 5: the last speech' },
        { karte: 'dream' }, { karte: 'cues' },
        { frage: 'dream', t: 'When the craftsmen bring a man with a lantern, everybody laughs. When Will says “moonlight”, everybody *sees* it. Why?', hilfe: ['The lantern shows …, but the word …', 'The audience laughs because …', 'We imagine the moon ourselves, so …'] },
        { zu: 'a3-letter' }] });

    // ------------------------------------------------------------------ Der Brief
    WO.szene('a3-letter', { akt: 'a3', name: 'The letter', ort: 'tavern', schritte: [
        { titel: 'August 1596', sub: 'On the road, an inn in Kent' },
        { leute: [{ id: 'me', x: 880 }, { id: 'carrier', x: 1110, von: 1500, um: true }] },
        { n: 'The plague is back in London, so the company is on tour: town halls, barns, inns. You have slept in nine beds in eleven days.' },
        { s: 'carrier', t: 'Is there a Shakespeare here? I’ve been running after you since London. It’s from Stratford.' },
        { n: 'You take the letter. It is not Anne’s voice on the outside, it is the handwriting of a clerk. Nobody pays a clerk for good news.' },
        { n: 'Next door, Will is putting on a grey beard. In ten minutes he has to be a funny old man.' },
        { wahl: [
            { t: 'Give him the letter now.', do: { will: 1, flag: 'briefJetzt' }, dann: [
                { leute: [{ id: 'me', x: 840 }, { id: 'will', x: 1040, um: true, laune: 'sorge' }] }, { n: 'He reads it standing. It is very short. He reads it again, as if there might be a second page.' },
                { s: 'will', m: 'traurig', t: 'Hamnet.' },
                { n: 'Then the drum calls. He goes out and says every line, and the hall laughs in all the right places. Nobody notices anything. You notice.' }] },
            { t: 'Give it to him after the play.', do: { flag: 'briefSpaeter' }, dann: [
                { n: 'For two hours you watch him being funny. The letter lies in your pocket like a stone.' }, { leute: [{ id: 'me', x: 840 }, { id: 'will', x: 1040, um: true, laune: 'sorge' }] },
                { s: 'will', m: 'traurig', t: 'Hamnet. … You knew?' }, { n: 'You nod. “Since the first scene.”' },
                { s: 'will', m: 'traurig', t: 'Then he was alive for two more hours. … Thank you.' }] }] },
        { n: 'Hamnet Shakespeare was eleven years old.' },
        { s: 'will', m: 'traurig', t: 'There’s a mark on our kitchen door. That’s how tall he is. I don’t even know if it is still right.' },
        { wahl: [
            { t: 'Say nothing. Sit down next to him.', do: { will: 2 }, dann: [{ n: 'You sit. The candle gets shorter. After a long time he says, not really to you:' }, { s: 'will', m: 'traurig', t: 'Judith has never been *one* person before.' }] },
            { t: '“Go home. We can manage without you.”', do: { will: 1, company: -1 }, dann: [{ s: 'will', m: 'traurig', t: 'Four days on the road. They have buried him already. I would be in time for a stone. … I’ll go. Wake me at four.' }] },
            { t: '“He is in a better place now.”', dann: [{ s: 'will', m: 'wut', t: 'Everyone will tell me that this week. Please: not you.' }] }] },
        { karte: 'hamnet' },
        { n: 'Some time later you copy out the parts for a new play. There is a mother in it who has lost her son. The others on stage tell her that she is mad, and that she loves her grief too much. This is her answer:' },
        { q: 'Grief fills the room up of my absent child,\nLies in his bed, walks up and down with me,\nPuts on his pretty looks, repeats his words,\n[[Remembers me|reminds me]] of all his [[gracious parts|lovely qualities]],\n[[Stuffs out|fills, so that they look as if somebody were in them]] his [[vacant|empty]] [[garments|clothes]] with his [[form|shape, body]];\nThen have I reason to be [[fond|in love with; but also an old word for “foolish”]] of grief?', by: 'Constance, King John, act 3, scene 4' },
        { frage: 'grief', t: 'Grief does six things in these lines, like a person who has moved in. Which of them hits you hardest, and why? One or two sentences.', hilfe: ['“Lies in his bed” because …', 'The empty clothes: …', 'Grief is described as if it were …, so …'] },
        { notiz: 'grief', buch: ['hamnet', 'griefText'] },
        { zu: 'a3-shoreditch' }] });

    // ------------------------------------------------------------------ Schnee in Shoreditch
    WO.szene('a3-shoreditch', { akt: 'a3', name: 'Snow in Shoreditch', ort: 'shoreditch', schritte: [
        { titel: '28 December 1598', sub: 'Shoreditch, snow' },
        { leute: [{ id: 'me', x: 300, von: 100 }] },
        { n: 'The Theatre has been dark for more than a year. The house belongs to the Burbages, but the *ground* under it belongs to Giles Allen, and the lease has run out. Master Allen has a plan for the old wood. Master Allen is also spending Christmas in the country.' },
        { gang: { start: 300, text: 'Everybody has come with an axe. Talk to them, then start.', punkte: [
            { id: 'burb', x: 560, name: 'Richard Burbage', wer: 'burbage', schritte: [
                { s: 'burbage', t: 'My father built this house. It killed him, I think. Now Allen says: the ground is mine, so the house is mine. My lawyer says: you may *take it away*. So we’re taking it away.' },
                { wahl: [
                    { t: '“Is that legal?”', do: { crown: 1 }, dann: [{ s: 'burbage', m: 'skeptisch', t: 'Ask me again when we’re in court. We *will* be in court.' }] },
                    { t: '“Where do we put a whole theatre?”', do: { company: 1 }, dann: [{ s: 'burbage', m: 'froh', t: 'Across the river. Bankside. I’ve rented a wet garden round the corner from the Rose. Henslowe is going to *cry*.' }] }] }, { buch: 'theatre' }] },
            { id: 'bess', x: 830, name: 'Bess', wer: 'bess', wenn: 'bess', seite: true, schritte: [
                { s: 'bess', m: 'froh', t: 'Surprised? I sell nuts now. It’s almost honest. You’re stealing a *house*, and they used to chase me for a purse.' },
                { wahl: [{ t: '“Could you watch the road for us?”', do: { crowd: 1, flag: 'wache' }, dann: [{ s: 'bess', t: 'Two whistles if somebody comes. Then we’re even. … No, we’re not. We’re never going to be even, are we?' }] }, { t: '“It’s not stealing. It’s ours.”', dann: [{ s: 'bess', m: 'skeptisch', t: 'That’s what I always said.' }] }] }] },
            { id: 'webs', x: 1120, name: 'A young man with a cart', wer: 'webster', seite: true, schritte: [
                { s: 'webster', t: 'John Webster. My father rents out the carts. I only drive. Well. I also write. A bit.' },
                { s: 'webster', t: 'I have no play yet. I have one *line*. There’s a duchess. She has married the man she loves, and her brothers want to destroy her for it. They lock her up, they take her children, her name, everything. They tell her she is nobody now. And she says:' },
                { q: 'I am Duchess of Malfi still.', by: 'John Webster, The Duchess of Malfi, act 4: written about fifteen years later' },
                { wahl: [
                    { t: '“Why *still*?”', do: { crowd: 1 }, dann: [{ s: 'webster', m: 'froh', t: 'You heard it! Take the word away and it’s a visiting card. *With* it, it’s a war.' }] },
                    { t: '“And then?”', dann: [{ s: 'webster', t: 'Then they kill her. But they never get that word back.' }] }] },
                { notiz: 'webster', buch: ['webster', 'malfi'] }] },
            { id: 'street', x: 1560, name: 'Peter Street, carpenter', wer: 'street', schritte: [
                { s: 'street', t: 'A house like this is a puzzle. Oak, no nails where it matters, every beam fits in *one* place only. So: each piece gets a number, cut with a knife. Roman, because you can’t cut a round number.' },
                { s: 'street', m: 'skeptisch', t: 'And always from the top. If you take away a piece while another one is resting on it, you won’t need a theatre any more. You’ll need a priest.' }, { do: { flag: 'zimmer' } }, { buch: 'street' }] },
            { id: 'will', x: 1980, name: 'Will', wer: 'will', schritte: [
                { s: 'will', t: 'I bought a house. Last year, in Stratford. The second biggest in town, ten fireplaces. My father has a coat of arms now. *Non sanz droict*: not without right.' },
                { wahl: [
                    { t: '“You must be proud.”', dann: [{ s: 'will', m: 'traurig', t: 'A coat of arms is something you hand down to your son.' }] },
                    { t: '“Ten fireplaces. And you live in a rented room.”', do: { will: 1 }, dann: [{ s: 'will', m: 'skeptisch', t: 'I’ve noticed. I make homes for everyone. Danes, fairies, Romans.' }] }] }, { buch: 'newplace' }] },
            { id: 'los', x: 1820, name: 'The Theatre: start', ende: true, schritte: [{ s: 'street', m: 'laut', t: 'Lanterns up! We start at the top!' }, { zu: 'a3-timber' }] }] } }] });

    // ------------------------------------------------------------------ Das Haus wird zerlegt
    WO.szene('a3-timber', { akt: 'a3', name: 'A theatre disappears', ort: 'abbau', schritte: [
        { spiel: 'abbau', von: 0, bis: 4 },
        { wenn: 'wache', dann: [{ ton: 'pfiff' }, { n: 'Two whistles from the end of the road. Good old Bess. Burbage has just enough time to find the paper with the lease.' }] },
        { leute: [{ id: 'me', x: 830 }, { id: 'allenman', x: 1080, von: 1500, um: true }] },
        { s: 'allenman', m: 'wut', t: 'Stop! In the name of Master Allen! You are breaking into his property with swords and axes!' },
        { wahl: [
            { t: 'Show him the lease: “The ground is yours, sir. The wood is ours. You may read it.”', do: { crown: 1, company: 1 }, dann: [{ s: 'allenman', m: 'sorge', t: 'I … it is dark. I’ll have to ask Master Allen. He is … in Essex.' }, { n: '*You*, *sir*, and a piece of paper. By the time Master Allen has read his post, there will be nothing left to read it in.' }] },
            { t: '“Thou hast a spear and I have forty friends. Good night to thee.”', do: { crowd: 1, crown: -1 }, dann: [{ s: 'allenman', m: 'wut', t: '*Thee?!* I shall remember that! The court will hear every word!' }, { n: 'It will. In his complaint Allen calls it a riot.' }] },
            { t: '“We’re only repairing it.”', do: { crowd: 1 }, dann: [{ s: 'allenman', m: 'skeptisch', t: 'You are repairing it … onto a *cart*?' }, { n: 'In fact, that is exactly what the players’ friends told the people in the street. Behind you, very quietly, a roof drives past.' }] }] },
        { leute: [] }, { spiel: 'abbau', von: 4, bis: 8 },
        { n: 'When the last beam is on the cart, there is only a ring in the snow. Somebody has left a nutshell in the middle.' },
        { karte: 'timber' }, { zu: 'a3-globe' }] });

    WO.szene('a3-globe', { akt: 'a3', name: 'The Globe', ort: 'aufbau', schritte: [
        { bild: { weg: ['hut', 'thatch', 'top', 'heavens', 'middle', 'tiring', 'ground', 'stage'] } },
        { titel: 'Spring 1599', sub: 'Bankside, round the corner from the Rose' },
        { spiel: 'aufbau' },
        { leute: [{ id: 'burbage', x: 760 }, { id: 'me', x: 920 }, { id: 'will', x: 1090, um: true }] },
        { s: 'burbage', t: 'One question is left. The roof. Tiles are safe and expensive. Straw is cheap. The money is nearly gone.' },
        { wahl: [
            { t: '“Tiles. What if there’s a fire?”', do: { flag: 'ziegel', company: 1 }, dann: [{ s: 'burbage', m: 'skeptisch', t: 'A *fire*. We play in the daytime! Who votes for straw? … Six to one. Sorry.' }] },
            { t: '“Straw. Save the money for costumes.”', do: { flag: 'stroh' }, dann: [{ s: 'burbage', m: 'froh', t: 'A theatre person! Straw it is.' }] }] },
        { n: 'Remember this roof.' },
        { s: 'burbage', t: 'Now listen, this is new. No Henslowe, no landlord. Half of the house belongs to my brother and me, the other half to five of the players. Will gets a tenth.' },
        { s: 'will', t: 'I write the plays, I act in them, and now I own a piece of the door where people pay. Do you remember what Henslowe said to me? *Wrap fish in it.*' },
        { notiz: 'sharers', buch: 'globe99' }, { zu: 'a3-end' }] });

    // ------------------------------------------------------------------ Das leere Globe
    const frag = (id, name, schritte) => ({ id, name, schritte });
    WO.szene('a3-end', { akt: 'a3', name: 'The empty stage', ort: 'playhouse', schritte: [
        { bild: { fahne: 'globe', publikum: { y: 0, g: 0, l: 0 }, buehne: [{ id: 'will', x: 560 }, { id: 'me', x: 660, um: true }] } },
        { titel: 'Candlelight', sub: 'The Globe, the evening before the first play' },
        { n: 'It smells of fresh wood and old paint. Nobody has ever spoken a line in this house. Will stands in the middle of the stage and doesn’t dare to.' },
        { gespraech: 2, n: 'You can ask him **two** things tonight.', punkte: [
            frag('craft', 'What is the difference between us and the craftsmen?', [{ s: 'will', m: 'froh', t: 'None! They love it, they’re terrible, and they ask exactly the right question: how do you bring in the moon? They only don’t trust the answer. They think people are stupid.' }, { s: 'will', t: 'People aren’t stupid. You just have to leave them something to do.' }]),
            frag('hamnet', 'Do you still think about him?', [{ s: 'will', m: 'traurig', t: 'In every play there is now a place where he could walk in. I leave the door open. That’s all.' }, { s: 'will', t: 'I have an idea for two twins and a shipwreck. One thinks the other is dead. And at the end, he isn’t.' }, { do: { will: 1 } }]),
            frag('kempe', 'Is Kempe going to stay?', [{ s: 'will', m: 'skeptisch', t: 'Kempe wants to make jokes that I haven’t written. I want to write people who are funny when they’re desperate. This house is round, but it’s not big enough for both.' }]),
            frag('dauer', 'Will all this last?', [{ s: 'will', t: 'The house? Wood and straw. Thirty years, if nobody is stupid. The words? Nobody keeps plays. It’s like keeping yesterday’s soup.' }])] },
        { s: 'will', t: 'Your turn. You’re standing on an empty stage, you have no lantern and no dog. Take me somewhere. But don’t tell me the name of the place.' },
        { frage: 'words', gross: true, t: 'Paint a place from *your* world with words, in three to six lines: a bus stop at 3 a.m., a school corridor after the last lesson, a kitchen on Sunday … Don’t name it. Use at least two senses, and let one *thing* behave like a person.', hilfe: ['The lamp …', 'It smells of …', 'Somewhere a … is …', 'The silence sits …'] },
        { s: 'will', m: 'froh', t: 'I know where I am. … It’s strange. Nobody has built anything, and I’m cold.' },
        { q: 'Can this [[cockpit|small arena for cock-fights]] hold\nThe [[vasty|huge]] fields of France? Or may we [[cram|squeeze]]\nWithin this wooden O the very [[casques|helmets]]\nThat did [[affright|frighten]] the air at Agincourt? […]\nPiece out our imperfections with your thoughts.', by: 'Henry V, Prologue, 1599' },
        { karte: 'globe' }, { do: { will: 1 } }, { buch: 'prologue' },
        { ende: 'a3' }] });
})();
