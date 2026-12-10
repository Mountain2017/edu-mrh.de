/* The Wooden O – Prolog und Akt 1 „A Penny for the Yard“ (1592). Format der Schritte: siehe Kopf von wo-kern.js */
(function () {
    'use strict';
    const WO = window.WO;
    WO.AKTE.push({ id: 'a1', nr: 'Act I', titel: 'A Penny for the Yard', jahr: '1592', start: 'p-river', da: true, text: 'A playhouse door, two thousand faces and a man called Will.' },
        { id: 'a2', nr: 'Act II', titel: 'Plague', jahr: '1593–94', text: 'No plays, no pay. A patron might help – if your verses are good enough.' },
        { id: 'a3', nr: 'Act III', titel: 'Words Build the Stage', jahr: '1596–99', start: 'a3-book', text: 'A forest at midnight, at two in the afternoon. And a theatre that moves house.' },
        { id: 'a4', nr: 'Act IV', titel: 'Who Knows What?', jahr: '1601', text: 'Some gentlemen order a play about killing a king.' },
        { id: 'a5', nr: 'Act V', titel: 'The King’s Men', jahr: '1603–13', text: 'A new king, a dagger in the air, and a fire.' },
        { id: 'ep', nr: 'Epilogue', titel: 'Afterlife', jahr: '1623 · 1771 · today', text: 'What is left when the house is empty?' });

    const thou = [
        { n: 'You have just learned something about this city: *one small word can cost you a job.*' }, { notiz: 'thou', buch: 'thou' }];

    // ------------------------------------------------------------------ Prolog
    WO.szene('p-river', { akt: 'a1', name: 'The river', ort: 'river', schritte: [
        { titel: 'Prologue', sub: 'London, Friday, 3 March 1592' },
        { leute: [{ id: 'me', x: 800, von: 560 }] },
        { n: 'Six pennies in your pocket. One spare shirt. No work. Behind you: the largest city you have ever seen, and the loudest.' },
        { n: { any: 'Your master in Stratford had no more gloves to sell and no more bread to share. “Try London,” he said. “Everybody does.”', stranger: 'Your parents fled Antwerp because they prayed in the wrong church. Here they pray in the right one, and still some people shout *stranger* at your door. You want a place where everybody is somebody else.', disguise: 'The doublet is your brother’s, and so is the name {name}. In a skirt you could be a maid, a wife or a nuisance. In breeches you can walk into a room and ask for work.' } },
        { n: 'Across the Thames a flag is flying from a round building. A flag means: *today we play.* Where they play, they need hands.' },
        { leute: [{ id: 'me', x: 800 }, { id: 'tobias', x: 1010, von: 1300, um: true }] },
        { s: 'tobias', m: 'laut', t: 'Oars! Oars! Bankside for a penny, and I’ll throw in the gossip for free!' },
        { wahl: [
            { t: 'Take the boat. It costs a penny, but he looks like a man who knows things.', do: { d: -1, flag: 'tobias' }, dann: [
                { s: 'tobias', m: 'froh', t: 'In you get. See that flag? That’s the Rose. Half my passengers go there. The other half go to see the bears.' },
                { wahl: [
                    { t: '“Who do I ask for work?”', dann: [{ s: 'tobias', t: 'Philip Henslowe. Owns the Rose, and some houses you shouldn’t ask about. Tell him Tobias sent you. He owes me for last week.' }] },
                    { t: '“And if they ever close the playhouses?”', do: { crowd: 1 }, dann: [{ s: 'tobias', m: 'sorge', t: 'Then we starve together, the players and me. Nobody crosses a cold river for a sermon. When you see Henslowe, tell him Tobias sent you.' }] }] },
                { karte: 'watermen' }] },
            { t: 'Keep the penny. London Bridge is free.', do: { flag: 'bruecke' }, dann: [
                { s: 'tobias', m: 'skeptisch', t: 'Suit yourself. Don’t look up at the gate.' },
                { ort: 'bridge', leute: [{ id: 'me', x: 720, von: 480 }, { id: 'gatekeeper', x: 1080, um: true }] },
                { n: 'You look up at the gate.' },
                { s: 'gatekeeper', t: 'Everybody does. Traitors, all of them. Been up there so long that even the crows have lost interest.' },
                { wahl: [
                    { t: '“What did they do?”', dann: [{ s: 'gatekeeper', m: 'skeptisch', t: 'Plotted against the Queen. Or prayed with the wrong priest. Or knew somebody who did. Move along.' }] },
                    { t: 'Say nothing and keep walking.', do: { crown: 1 }, dann: [{ s: 'gatekeeper', m: 'froh', t: 'Clever child. Opinions are expensive in this town.' }] }] },
                { n: 'You cross faster than you planned to. Whatever you will write, say or play in this city: somebody is listening.' },
                { karte: 'heads' }] }] },
        { zu: 'a1-bankside' }] });

    // ------------------------------------------------------------------ Bankside
    const cut = [
        { leute: [{ id: 'me', x: 1420 }, { id: 'alden', x: 1690 }, { id: 'bess', x: 1600 }] },
        { n: 'A merchant’s wife stops to straighten her ruff. Behind her, a skinny girl in a boy’s cap has a very small knife in a very steady hand. She is cutting the strings of the lady’s purse. Nobody sees it. Except you.' },
        { wahl: [
            { t: 'Shout: “Thief!”', do: { crown: 1, crowd: -1, flag: ['cut', 'cutRuf'] }, dann: [
                { s: 'alden', m: 'staunt', t: 'My purse! Hold her!' }, { leute: [{ id: 'me', x: 1420 }, { id: 'alden', x: 1690, um: true }, { id: 'bess', x: 2300 }] },
                { n: 'The girl is gone before the word has reached the end of the street. She looks back once, at you, to remember your face.' },
                { s: 'alden', m: 'froh', t: 'God bless you. They hang people for less than what I carry. I am Mistress Alden. My husband sells cloth. I go to plays, which he does not know.' }, { do: { d: 1 } }, { n: 'She presses a penny into your hand.' }] },
            { t: 'Catch the girl’s eye. Shake your head, slowly.', do: { crowd: 1, flag: ['cut', 'bess'] }, dann: [
                { s: 'bess', m: 'staunt', t: '…' }, { n: 'The knife disappears. The lady walks on, with all her money and no idea.' },
                { s: 'bess', m: 'skeptisch', t: 'You could have shouted. They’d have whipped me, or worse. Why didn’t you?' },
                { wahl: [{ t: '“You looked hungry.”', dann: [{ s: 'bess', t: 'I’m always hungry. I’m Bess. I owe you one, and I don’t like owing.' }] }, { t: '“I’m new here. I need friends who see things.”', dann: [{ s: 'bess', m: 'froh', t: 'Then you’ve got one. Bess. I see *everything*.' }] }] }] },
            { t: 'Look away. It is not your business.', do: { flag: ['cut', 'cutWeg'] }, dann: [
                { n: 'Two strings, two cuts, gone. The girl walks past you and winks. The lady will notice at the playhouse door.' }] }] },
        { karte: 'purse' }];

    WO.szene('a1-bankside', { akt: 'a1', name: 'Bankside', ort: 'bankside', schritte: [
        { titel: 'Act I', sub: 'A Penny for the Yard' },
        { leute: [{ id: 'me', x: 330, von: 120 }] },
        { n: 'Bankside. The south bank of the river, just outside the power of the City fathers. So everything they forbid is here: taverns, bears, players.' },
        { buch: ['bankside', 'rose'] },
        { gang: { start: 330, punkte: [
            { id: 'pie', x: 640, name: 'Pie stall', wer: 'pieman', schritte: [
                { s: 'pieman', m: 'laut', t: 'Hot pies! Mutton pies! Eat now, the play is long and the beer is short!' },
                { wahl: [
                    { t: 'Buy a pie. (1 penny)', wenn: s => s.d > 0, do: { d: -1, flag: 'pie' }, dann: [{ s: 'pieman', m: 'froh', t: 'There. Don’t ask what’s in it and you’ll never be sad.' }] },
                    { t: '“What are they playing today?”', dann: [{ s: 'pieman', t: 'A new one. English lords, French witches, plenty of swords. They say the last scene makes grown men cry. Crying makes them hungry, so I’m all for it.' }] }] }],
                nochmal: [{ s: 'pieman', t: 'Back again? Pies don’t get younger.' }, { wahl: [{ t: 'Buy a pie. (1 penny)', wenn: s => s.d > 0 && !s.flags.pie, do: { d: -1, flag: 'pie' }, dann: [{ s: 'pieman', m: 'froh', t: 'Good choice. The only choice, in fact.' }] }, { t: '“Just looking.”' }] }] },
            { id: 'bill', x: 925, name: 'Playbill', schritte: [
                { q: 'At the Rose, this afternoon, at two of the clock: [[harey the vj|Harry the Sixth: a play about King Henry VI. Spelling was free in 1592, and even Shakespeare spelled his own name in several ways.]]. With the valiant [[Talbot|John Talbot, an English general in the Hundred Years War]], the witch [[Joan|Joan of Arc. The French saw a saint, the English a witch.]], and divers battles.', by: 'our invention. No playbill from these years has survived.' },
                { n: 'Two of the clock? There is no lamp in that round house and no roof over the middle. Of course: they need the *sun*.' }, { buch: ['flags', 'henry6'] }] },
            { id: 'frip', x: 1295, name: 'Second-hand clothes', wer: 'stallwoman', schritte: [{ s: 'stallwoman', t: 'Fine things, hardly worn! Lords die, servants sell. Dress like a somebody, love, and they’ll treat you like one.' }, { spiel: 'kleider' }, { buch: 'clothes' }], nochmal: [{ spiel: 'kleider' }] },
            { id: 'preach', x: 1568, name: 'Preacher', wer: 'preacher', schritte: [
                { s: 'preacher', m: 'wut', t: 'Two hundred people walk past my sermon! Two *thousand* walk into that house of sin!' },
                { q: 'The cause of [[plagues|deadly diseases. London had outbreaks again and again.]] is sin, if you look to it well: and the cause of sin are plays: therefore the cause of plagues are plays.', by: 'Thomas White, sermon at Paul’s Cross, 1577 (spelling modernised)' },
                { wahl: [
                    { t: '“That sounds logical. Is it?”', do: { crowd: 1 }, dann: [{ s: 'preacher', m: 'skeptisch', t: 'It is *perfectly* logical!' }, { n: 'A leads to B, B leads to C. Elegant, and wrong: the plague came in years without a single play. But crowds do spread disease, so the City has a second, better reason to hate the playhouses.' }] },
                    { t: 'Bow your head politely.', do: { crown: 1 }, dann: [{ s: 'preacher', m: 'froh', t: 'At last, a good soul. Tell them inside that they are all damned.' }] },
                    { t: '“Why do you preach right in front of the playhouse?”', do: { crowd: 1 }, dann: [{ s: 'preacher', m: 'sorge', t: 'Because … this is where the people are.' }] }] }, { buch: 'puritans' }] },
            { id: 'cut', x: 1740, name: 'A lady and a girl', wer: 'alden', wenn: s => !s.flags.cut, schritte: cut },
            { id: 'eleph', x: 2005, name: 'The Elephant', schritte: [{ n: 'A tavern. The door is open, it smells of beer and wet dog. *Later*, you tell yourself. *When I have earned something.*' }] },
            { id: 'rose', x: 2500, name: 'The Rose: ask for work', wer: 'henslowe', ende: true, schritte: [
                { wenn: '!cut', dann: cut.slice() },
                { leute: [{ id: 'henslowe', x: 2560, um: true }, { id: 'me', x: 2330 }] },
                { s: 'henslowe', m: 'wut', t: 'You’re late!' },
                { n: 'You have never seen this man before.' },
                { s: 'henslowe', t: 'My gatherer is drunk, or dead. It’s the same to me. Two thousand people want to give me money, and nobody is holding the box. Can you count?' },
                { wahl: [
                    { t: '“I can count, sir. You will not lose a penny.”', do: { company: 1 }, dann: [{ s: 'henslowe', m: 'skeptisch', t: '“Sir”. “You”. Somebody raised you well.' }, { n: 'You said *you*, not *thou*. Good.' }] },
                    { t: '“Thou needest help, friend? Thou art in luck.”', do: { company: -1 }, dann: [{ s: 'henslowe', m: 'wut', t: '*Thou?* Am I thy dog? Thy sweetheart? I am the owner of this house! … Can you count or not?' }] },
                    { t: '“Tobias the waterman sent me.”', wenn: 'tobias', do: { company: 1, d: 1 }, dann: [{ s: 'henslowe', m: 'sorge', t: 'Tobias. Yes. I owe him. Here, give him this penny, and tell him it’s a down payment.' }, { n: 'You say *you* to him, never *thou*. It seems to work.' }] }] },
                ...thou,
                { s: 'henslowe', t: 'Listen. First door, one penny: they stand in the yard. Want to sit? Another penny, up in the galleries. A cushion? One more. The lords’ room is sixpence, over the stage, where everyone can see them.' },
                { s: 'henslowe', m: 'laut', t: 'And look at their *hands*, not at their hats. A hat can lie.' },
                { zu: 'a1-door' }] }] } }] });

    // ------------------------------------------------------------------ An der Tür
    WO.szene('a1-door', { akt: 'a1', name: 'At the door', ort: 'playhouse', schritte: [
        { bild: { publikum: { y: .1, g: .05, l: 0 } } },
        { spiel: 'house' },
        { wenn: s => s.flags['spiel:house'] >= 2, dann: [{ s: 'henslowe', m: 'froh', t: 'Full yard, full galleries, and nobody important is shouting at me. I’ve had sons of bishops do this job worse.' }, { do: { company: 1 } }],
            sonst: [{ s: 'henslowe', m: 'skeptisch', t: 'Well. The house is full, God knows how. Some of them will complain. They always complain, and they always come back.' }] },
        { do: { d: 4 } }, { n: 'He counts four pennies into your hand. A day’s bread, a bed and a beer.' },
        { notiz: 'prices', buch: ['money', 'rose', 'audience'] },
        { karte: 'prices' },
        { s: 'henslowe', t: 'Now take the box round the back, to the tiring-house. Don’t run, don’t rattle, don’t steal.' },
        { zu: 'a1-tiring' }] });

    // ------------------------------------------------------------------ Hinter der Bühne
    WO.szene('a1-tiring', { akt: 'a1', name: 'The tiring-house', ort: 'tiring', schritte: [
        { leute: [{ id: 'me', x: 760, von: 420 }, { id: 'will', x: 1000, um: true }] },
        { n: 'The *tiring-house*: the place where players put on their at-tire. Twelve men in here are becoming forty people. One of them is kneeling on the floor, a sword under his arm, looking for something under a barrel.' },
        { s: 'will', m: 'sorge', t: 'Page nine. I have eight and I have ten. Are you a messenger, a player, or somebody I owe money to?' },
        { wahl: [
            { t: '“I carry the money box.”', dann: [{ s: 'will', m: 'froh', t: 'Then you are the most important person in this building. I’m Will. I play the small parts and mend the long ones.' }] },
            { t: 'Pull a page out from under his boot. “This one?”', do: { will: 1, company: 1 }, dann: [{ s: 'will', m: 'staunt', t: 'I have been standing on England’s greatest general. Thank you. I’m Will. I play the small parts and mend the long ones.' }] }] },
        { n: { any: 'He listens to the way you speak, and suddenly he stops moving.', disguise: 'He looks at you a moment longer than other people do.' } },
        { s: 'will', m: 'staunt', t: { any: 'Say that again. “Box.” … That’s not London. That’s *Stratford*! Don’t tell me how my father is. … How is my father?', stranger: 'You were not born here either. Flanders? My road to London took four days on foot. Yours was longer, I think.', disguise: 'Your doublet is buttoned for a left-handed brother.' } },
        { wahl: [
            { t: '“He still makes the best gloves in Henley Street.”', wenn: s => s.herkunft === 'craft', do: { will: 2 }, dann: [{ s: 'will', m: 'traurig', t: 'He made the best gloves. “Still” is kind of you.' }] },
            { t: '“Nobody has asked me that so nicely before.”', wenn: s => s.herkunft === 'stranger', do: { will: 2 }, dann: [{ s: 'will', t: 'Then they are fools. You have two languages and they have half of one.' }] },
            { t: '“… Are you going to tell them?”', wenn: s => s.herkunft === 'disguise', do: { will: 2 }, dann: [{ s: 'will', m: 'froh', t: 'Tell them what? Half our queens need a shave by five o’clock. In here, everyone is dressed as someone else.' }] },
            { t: '“I’d rather not talk about home.”', do: { will: 1 }, dann: [{ s: 'will', t: 'No. Nor would I. Shall we both be from nowhere?' }] }] },
        { leute: [{ id: 'me', x: 720 }, { id: 'will', x: 930 }, { id: 'robin', x: 1130, von: 1400, um: true }] },
        { s: 'robin', m: 'wut', t: 'Will! My skirt’s on fire! I mean: it *was* on fire. It’s out now. Who’s this?' },
        { s: 'will', t: 'This is Robin. He is thirteen. In a quarter of an hour he is Joan of Arc.' },
        { wahl: [
            { t: '“Why don’t women play the women?”', do: { crowd: 1 }, dann: [{ s: 'robin', m: 'skeptisch', t: 'Because it isn’t done. They say it’s indecent. So I do the crying and the dying and the kissing.' }, { s: 'will', m: 'skeptisch', t: 'In Italy they let women act, I hear, and Italy is still standing.' }] },
            { t: '“How do you learn to be a woman?”', dann: [{ s: 'robin', t: 'I watch my sister. Then I take away half of it. Too much and they laugh. Just enough, and they forget.' }] }] },
        { s: 'robin', m: 'sorge', t: 'If my voice breaks before Easter, I’m out. Every morning I sing one high note. *Every* morning.' },
        { notiz: 'boys', buch: ['boys', 'shakespeare'] }, { karte: 'boys' },
        { leute: [{ id: 'me', x: 720 }, { id: 'will', x: 930, um: true }, { id: 'robin', x: 1480 }] },
        { s: 'will', t: 'You want to stay? Then learn the house. If someone shouts “trap!” and you run to the roof, we lose a devil. Come, I’ll show you.' },
        { ort: 'playhouse', bild: { publikum: { y: .9, g: .9, l: .6 } } },
        { spiel: 'round' },
        { notiz: 'stage', buch: ['stage', 'globe'] },
        { zu: 'a1-house' }] });

    // ------------------------------------------------------------------ Das Haus lesen
    const augen = [
        { id: 'yard', x: 900, y: 500, name: 'Down in the yard', schritte: [
            { s: 'tom', m: 'froh', t: 'Shove in! I’m Tom. I’m buying nails for my master. That’s what my master thinks.' },
            { n: 'You stand shoulder to shoulder. Somebody’s beer runs down your sleeve. No roof, no seat, three hours. But the stage begins *at your chin*. No lord in the house is as close as you are.' },
            { wahl: [{ t: '“What do you want to see?”', dann: [{ s: 'tom', m: 'laut', t: 'Swords! Blood! And somebody getting called a dog. If it’s boring, I’ve got nuts, and I throw well.' }] }, { t: '“Doesn’t your neck hurt?”', dann: [{ s: 'tom', t: 'Only when they talk too long. When they *fight*, I forget I’ve got a neck.' }] }] },
            { do: { flag: 'augeY' } }] },
        { id: 'gallery', x: 560, y: 300, name: 'Up in the gallery', schritte: [
            { s: 'alden', t: 'Sit, sit. Two pence, a roof and a view. My husband thinks I am at my sister’s.' },
            { wenn: 'cutWeg', dann: [{ s: 'alden', m: 'traurig', t: 'Some devil took my purse in the street. A neighbour had to lend me the pennies.' }] },
            { n: 'From up here you see the stage *and* the crowd. It is like watching two plays at once.' },
            { wahl: [{ t: '“Why do you come?”', dann: [{ s: 'alden', m: 'traurig', t: 'We buried two children in the last plague. At home I must be strong. Here I can cry for an hour about somebody else’s son, and no one asks me why.' }] }, { t: '“Do you understand all the long words?”', dann: [{ s: 'alden', m: 'skeptisch', t: 'I can’t write my name. But I can tell you every turn of *The Spanish Tragedy*. One has ears.' }] }] },
            { do: { flag: 'augeG' } }] },
        { id: 'lords', x: 900, y: 190, name: 'The lords’ room', schritte: [
            { s: 'vane', m: 'skeptisch', t: 'You’re blocking my light. The people cannot see my hat.' },
            { n: 'The most expensive seats are *above and behind* the stage. From here you look at the players’ backs. But everyone in the house looks at *you*.' },
            { wahl: [{ t: '“Can you see the play at all?”', do: { crown: -1, crowd: 1 }, dann: [{ s: 'vane', m: 'skeptisch', t: 'The play? One *hears* a play. One goes to *see* a bear.' }] }, { t: '“What does your lordship hope to hear?”', do: { crown: 1 }, dann: [{ s: 'vane', t: 'One good line that I can use at court tonight, as if I had thought of it myself. And who should sit on a throne. And why.' }] }] },
            { do: { flag: 'augeL' } }] }];
    const gelesen = s => s.flags.augeY && s.flags.augeG && s.flags.augeL;

    WO.szene('a1-house', { akt: 'a1', name: 'Reading the house', ort: 'playhouse', schritte: [
        { bild: { publikum: { y: 1, g: 1, l: 1 }, laune: { y: 3, g: 4, l: 4 } } },
        { wenn: '!warAuf', dann: [
            { s: 'will', m: 'sorge', t: 'Hear that? That’s not applause. That’s two thousand people cracking nuts. Alleyn can hold them, but he needs to know what they want *next*, scene by scene. From in here I’m blind.' },
            { s: 'will', t: 'You’ve got eyes. Stand behind the curtain and tell us which scene to give them. Or look at them first. From close up.' }, { do: { flag: 'warAuf' } }] },
        { gang: { start: 900, still: true, text: 'Three kinds of people are waiting. Look at the play through their eyes – or start at once.', punkte: augen.concat([
            { id: 'los', x: 1250, y: 440, name: 'Give the sign: start the play', ende: true, schritte: [
                { wenn: s => gelesen(s) && !s.kann.includes('read'), dann: [{ kann: 'read' }] },
                { wenn: s => !gelesen(s), dann: [{ n: 'You have not looked at everyone yet. You will have to guess.' }] },
                { zu: 'a1-show' }] }]) } }] });

    WO.szene('a1-show', { akt: 'a1', name: 'The performance', ort: 'playhouse', schritte: [
        { bild: { publikum: { y: 1, g: 1, l: 1 } } },
        { ton: 'trompete' }, { n: 'Three blasts of a trumpet. The nuts stop. A man in black steps into the sunlight, and has to turn it into night.' },
        { q: 'Hung be the [[heavens|here two things at once: the sky, and the painted roof over the stage, which the players really hung with black cloth for a tragedy]] with black, yield day to night!\n[[Comets|signs that great men will die or kingdoms will fall]], importing change of times and states,\nBrandish your crystal tresses in the sky,\nAnd with them [[scourge|whip, punish]] the bad revolting stars\nThat have consented unto Henry’s death!', by: 'Henry VI, Part 1, act 1, scene 1: the first words of the play' },
        { spiel: 'hold' },
        { wenn: s => s.flags['spiel:hold'] >= 1, dann: [
            { ton: 'jubel' }, { bild: { laune: { y: 9, g: 9, l: 8 } } },
            { n: 'For a moment after the last line there is no sound at all. Then the whole wooden house roars.' },
            { do: { crowd: 2, company: 1, will: 1 } }, { notiz: 'mixed' },
            { q: 'How would it have joyed brave Talbot … to think that after he had lain two hundred years in his tomb, he should triumph again on the stage, and have his bones new [[embalmed|treated so that a dead body does not decay]] with the tears of ten thousand spectators at least.', by: 'Thomas Nashe, Pierce Penniless, 1592: someone who saw a play like this one' },
            { frage: 'mixed', t: 'Sword fights for the yard, tears for the gallery, politics for the lords, all in *one* play. Which film, series or game today does the same? Say how.', hilfe: ['… gives the kids … and their parents …', 'One scene for everybody:', 'It works on more than one level because …'] },
            { zu: 'a1-office' }],
            sonst: [
                { bild: { laune: { y: 1, g: 2, l: 2 } } },
                { s: 'will', m: 'sorge', t: 'We lost them. It happens. It happened to Kyd, and he is better than me.' },
                { wenn: s => !s.kann.includes('read'), dann: [{ s: 'will', t: 'You were guessing, weren’t you? There’s another show tomorrow. Go and stand *with* them first. Yard, gallery, lords.' }], sonst: [{ s: 'will', t: 'Same house tomorrow. You can read them now, so *use* it: look who is slipping away, and give the next scene to them.' }] },
                { zu: 'a1-house' }] }] });

    // ------------------------------------------------------------------ Henslowes Kasse
    WO.szene('a1-office', { akt: 'a1', name: 'Henslowe’s book', ort: 'office', schritte: [
        { leute: [{ id: 'henslowe', x: 790 }, { id: 'me', x: 1040, um: true }] },
        { n: 'Evening. The little clay boxes have only one slot. To get the money out, you have to smash them.' }, { ton: 'muenze' },
        { s: 'henslowe', m: 'froh', t: 'Nine hundred and twenty pence for the house. Twelve pence to the shilling, twenty shillings to the pound. Well? What do I write in my book?' },
        { wahl: [
            { t: '“£3 16s 8d”', do: { company: 1 }, dann: [{ s: 'henslowe', m: 'staunt', t: 'Quick! Where did you learn that? Never mind.' }] },
            { t: '“£9 2s 0d”', dann: [{ s: 'henslowe', m: 'skeptisch', t: 'If only. A pound is two hundred and forty pence. Three pounds, sixteen shillings, eightpence.' }] },
            { t: '“£46 0s 0d”', dann: [{ s: 'henslowe', m: 'froh', t: 'Ha! Forty-six *groups of twenty*, yes. I’d retire. No: three pounds, sixteen shillings, eightpence.' }] }] },
        { q: '[[ne|Henslowe writes “ne” next to some plays. Most scholars think it means “new”. Nobody is sure.]] — [[Rd|received]] at harey the vj the 3 of marche [[1591|For Henslowe the new year begins on 25 March. For us, this is already 1592.]] … iijˡⁱ xvjˢ viijᵈ', by: 'Henslowe’s Diary: the real entry for this afternoon' },
        { karte: 'takings' }, { buch: ['diary', 'henslowe', 'alleyn'] },
        { leute: [{ id: 'henslowe', x: 790 }, { id: 'me', x: 1040 }, { id: 'will', x: 1230, von: 1500, um: true }] },
        { s: 'will', t: 'A good house, Master Henslowe. I wondered … the writers …' },
        { s: 'henslowe', t: 'The writers have been paid. Six pounds for a play, once. After that it belongs to the company. They can cut it, sell it or wrap fish in it.' },
        { wahl: [
            { t: '“But the people came for the *story*!”', do: { will: 1, company: -1 }, dann: [{ s: 'henslowe', m: 'skeptisch', t: 'They came for Ned Alleyn’s legs. Nobody asks who wrote it. Is there a name on the playbill? There is not.' }, { s: 'will', m: 'skeptisch', t: 'He’s right. There isn’t.' }] },
            { t: '“And what does a costume cost?”', do: { company: 1 }, dann: [{ s: 'henslowe', m: 'froh', t: 'Now *that* is a question. Alleyn has a cloak, black velvet, silver and gold: more than twenty pounds.' }, { s: 'will', m: 'skeptisch', t: 'Three plays and a bit. I have done the sum. Often.' }] }] },
        { notiz: 'owner', buch: 'writers' },
        { s: 'henslowe', t: 'You can come back tomorrow. Bring your own lunch.' },
        { do: { flag: 'stelle' } },
        { s: 'will', m: 'froh', t: 'That was a contract, believe me. Come on, the Elephant is open. There’s somebody you should meet, and somebody you should be careful with.' },
        { zu: 'a1-tavern' }] });

    // ------------------------------------------------------------------ Taverne
    WO.szene('a1-tavern', { akt: 'a1', name: 'The Elephant', ort: 'tavern', schritte: [
        { leute: [{ id: 'me', x: 560, von: 300 }, { id: 'kyd', x: 780 }, { id: 'marlowe', x: 1180, um: true }, { id: 'will', x: 1480, um: true }] },
        { n: 'Smoke, beer, three languages and one very bad lute. In the corner, people who live from sentences.' }, { buch: 'elephant' },
        { gang: { start: 560, text: 'Talk to whoever you like. Nobody here is in a hurry.', punkte: [
            { id: 'kyd', x: 780, name: 'Thomas Kyd', wer: 'kyd', seite: true, schritte: [
                { s: 'kyd', t: 'You work the door at the Rose? Then you’ve counted my money. *The Spanish Tragedy*, that’s me. They’re giving it again in eleven days.' },
                { s: 'kyd', t: 'Do you want to know how you write a hit? A murder. A father who can’t get justice. And a man who is losing his mind in *very good order*. Listen:' },
                { q: 'O eyes, no eyes, but [[fountains|springs of water]] [[fraught|filled]] with tears;\nO life, no life, but lively form of death;', by: 'Thomas Kyd, The Spanish Tragedy, act 3 (spelling modernised): Hieronimo has found his son murdered' },
                { s: 'kyd', t: 'Now you. What comes next?' },
                { wahl: [
                    { t: '“O world, no world, but mass of public wrongs!”', do: { flag: 'kydJa' }, dann: [{ s: 'kyd', m: 'staunt', t: 'Word for word! You heard the machine: *O x, no x, but …* From his eyes, to his life, to the whole world.' }] },
                    { t: '“My son is dead and I am very sad.”', dann: [{ s: 'kyd', m: 'froh', t: 'True. And nobody has ever paid a penny for it. The line is: “O world, no world, but mass of public wrongs.”' }] },
                    { t: '“O world, thou art unjust to me today!”', dann: [{ s: 'kyd', m: 'skeptisch', t: 'Not bad, but you’ve broken the pattern. The line is: “O world, no world, but mass of public wrongs.” Eyes, life, world. It *grows*.' }] }] },
                { frage: 'kyd', t: 'Build your own with Kyd’s machine. Something from your life: serious or silly.', hilfe: ['O …, no …, but …', 'O Monday, no day, but …', 'O phone, no phone, but …'] },
                { s: 'kyd', m: 'froh', t: 'I’ll steal that. Everyone steals here. Listen, if they ever come for my papers …' },
                { n: 'He stops, looks at the door, and laughs it away. You will remember that.' },
                { do: { flag: 'kyd', crowd: 1 } }, { notiz: 'kyd', buch: ['kyd', 'spanish'] }],
                nochmal: [{ s: 'kyd', t: 'Revenge, my friend. They never get tired of it.' }] },
            { id: 'marl', x: 1180, name: 'Christopher Marlowe', wer: 'marlowe', schritte: [
                { s: 'marlowe', m: 'skeptisch', t: 'So you are the new pair of eyes. Kit Marlowe. Cambridge, Canterbury, and places I am not allowed to mention.' },
                { s: 'marlowe', t: 'My father makes shoes. His father makes gloves. We were born two months apart. The only difference is that I went to university, and *he* never lets me forget that I don’t forget it.' },
                { wahl: [
                    { t: '“Is Will any good?”', do: { will: 1 }, dann: [{ s: 'marlowe', t: 'He steals from all of us and it comes out *warm*. I write men who want the world. He writes a boy who holds his father’s hand. It’s extremely annoying.' }] },
                    { t: '“Which places aren’t you allowed to mention?”', do: { crown: -1 }, dann: [{ s: 'marlowe', m: 'froh', t: 'Good question. Don’t ask it again, not here, and not to me.' }] }] },
                { do: { flag: 'marlowe' } }, { buch: 'marlowe' }],
                nochmal: [{ s: 'marlowe', t: 'Drink something. You look like an honest person, it makes everyone nervous.' }] },
            { id: 'bess', x: 960, name: 'Someone under the table', wer: 'bess', wenn: 'bess', seite: true, schritte: [
                { leute: [{ id: 'me', x: 860 }, { id: 'kyd', x: 700 }, { id: 'bess', x: 1000, um: true }, { id: 'marlowe', x: 1240, um: true }, { id: 'will', x: 1480, um: true }] },
                { s: 'bess', t: 'Psst. I said I don’t like owing. See the man by the barrels? Grey cloak. Hasn’t touched his beer. He writes down who talks to Marlowe.' },
                { wahl: [
                    { t: 'Warn Marlowe.', do: { company: 1, crown: -1, flag: 'warnung' }, dann: [{ s: 'marlowe', m: 'froh', t: 'The one in grey? I know. I know who pays him. I’ve been paid by the same man.' }] },
                    { t: 'Keep it to yourself.', do: { crown: 1 }, dann: [{ s: 'bess', m: 'skeptisch', t: 'Wise. Or cowardly. From outside they look the same.' }] },
                    { t: 'Share your pie with Bess.', wenn: 'pie', do: { crowd: 2, flag: 'bessFreund' }, dann: [{ s: 'bess', m: 'staunt', t: 'For me? … Now I owe you *again*. You’re terrible.' }] }] }] },
            { id: 'will', x: 1480, name: 'Will: call it a night', wer: 'will', ende: true, schritte: [
                { s: 'will', t: 'You’ve met the kings of this town. One is afraid of the Queen’s spies, the other *is* one, sometimes. And I have a page to write before my candle is gone.' },
                { wahl: [
                    { t: '“Why do you write at night?”', do: { will: 1 }, dann: [{ s: 'will', m: 'froh', t: 'Because all day I am being other people. Good night. Two o’clock tomorrow. Bring your eyes.' }] },
                    { t: '“The boy in the play, Talbot’s son. Is he real?”', do: { will: 2, flag: 'sohn' }, dann: [{ s: 'will', m: 'traurig', t: 'There was a real one. He died next to his father, in France. I gave him a few words to say.' }, { n: 'He wants to add something, and doesn’t.' }] }] },
                { zu: 'a1-crow' }] }] } }] });

    // ------------------------------------------------------------------ Die Krähe
    WO.szene('a1-crow', { akt: 'a1', name: 'The upstart crow', ort: 'pauls', schritte: [
        { titel: 'Half a year later', sub: 'St Paul’s Churchyard, autumn 1592' },
        { leute: [{ id: 'me', x: 620, von: 380 }, { id: 'harper', x: 880, um: true }] },
        { n: 'It was a golden spring. Then, in June, there was a riot in Southwark, and the Queen’s Council closed every playhouse. Then the plague came. Look at the red cross on that door.' },
        { s: 'harper', t: 'You’re from the Rose, aren’t you? There’s no rose in bloom now. But people still read. This one sells fast: a dead man’s last words. Robert Greene. And your friend is in it.' },
        { wahl: [
            { t: 'Buy it. (1 penny)', wenn: s => s.d > 0, do: { d: -1, flag: 'heft' }, dann: [{ s: 'harper', t: 'Read it before *he* does. Or bring it to him yourself. That’s kinder.' }] },
            { t: '“May I just look?”', dann: [{ s: 'harper', m: 'skeptisch', t: 'Wash your hands first. … Oh, go on. Page near the end. And then let him hear it from a friend.' }] }] },
        { buch: ['harper', 'greene', 'plague'] },
        { leute: [{ id: 'me', x: 620 }, { id: 'harper', x: 1420 }, { id: 'will', x: 880, von: 1300, um: true }] },
        { s: 'will', t: 'You have a face like a funeral. What is it?' },
        { n: 'You hold out the pamphlet. And for the next few minutes, you are not {name}. **You are Will.** You are twenty-eight. You have no university, three children, and a closed theatre. You read:' },
        { rolle: 'will', bild: {} },
        { spiel: 'crow' },
        { n: '*Will*, what do you do?' },
        { wahl: [
            { t: 'Write an angry answer tonight.', do: { flag: 'zorn' }, dann: [{ n: 'You sharpen three pens. You write two pages. You call him things that would make a waterman blush. Then you see the date: he died in September, alone and in debt. You cannot win against a dead man. You light the candle with it.' }] },
            { t: 'Laugh. “Shake-scene” is actually quite good.', do: { flag: 'lachen' }, dann: [{ n: 'It *is* good. It hurts, and it is good. That is the annoying thing about writers.' }] },
            { t: 'Say nothing. Write a better play.', do: { flag: 'schweigen' }, dann: [{ n: 'You fold the paper very small. *An upstart crow.* Good. Crows are clever, they live anywhere, and you cannot get rid of them.' }] },
            { t: 'Ask who else has read it.', do: { flag: 'sorge' }, dann: [{ n: 'Everyone. That is how print works. Marlowe has read it. Henslowe has had it read to him. And somewhere, a carrier is taking a copy to Stratford.' }] }] },
        { rolle: null, bild: {} },
        { karte: 'crow' }, { notiz: 'crow', buch: ['blank', 'crowtext'] },
        { s: 'will', m: 'traurig', t: 'Walk with me, {name}. I don’t want to go home with only *him* for company.' },
        { do: { will: 1 } }, { zu: 'a1-candle' }] });

    // ------------------------------------------------------------------ Kerzenlicht
    const frag = (id, name, sch) => ({ id, name, schritte: sch });
    WO.szene('a1-candle', { akt: 'a1', name: 'By candlelight', ort: 'chamber', schritte: [
        { titel: 'Candlelight', sub: 'Will’s room, the same night' },
        { leute: [{ id: 'will', x: 920 }, { id: 'me', x: 700 }] },
        { n: 'A bed, a table, a candle that has to last. Outside, the bell of St Helen’s counts the dead. Will moves his papers so that you can sit.' },
        { s: 'will', t: 'Ask me something. Anything. It’s better than listening to that bell.' },
        { gespraech: 3, n: 'You can ask him **three** things tonight.', punkte: [
            frag('kinder', 'Do you miss your children?', [
                { s: 'will', m: 'froh', t: 'Susanna is nine and corrects my Latin. Judith and Hamnet are seven. Twins. He had lost both front teeth when I saw him last. They will be back by now. The teeth. I haven’t seen them.' },
                { wenn: 'sohn', dann: [{ s: 'will', m: 'traurig', t: 'You asked me about Talbot’s boy. When I wrote that scene, I had to give him a face. I won’t use that face again.' }] }, { do: { will: 1 } }]),
            frag('anne', 'Is your wife angry that you left?', [
                { s: 'will', t: 'I was eighteen. Anne was twenty-six, and six months later there was a child, and a village that could count. She runs a house with three children and my parents in it.' },
                { s: 'will', m: 'traurig', t: 'She isn’t angry. She’s tired. I could write you an angry woman in an hour. I don’t know how to write that.' }, { do: { will: 1 } }]),
            frag('vater', 'What happened to your father?', [
                { s: 'will', t: 'When I was four he was bailiff, the first man in Stratford. He wore a scarlet gown, and people stepped off the path for him. Then the debts came. Now he doesn’t even go to church, because that’s where they would arrest him.' },
                { s: 'will', m: 'skeptisch', t: 'I have seen what a gown does to people, and what they do when it’s gone. You would be surprised how many kings I can make out of that.' }, { do: { will: 1 } }]),
            frag('weg', 'Why did you come to London?', [
                { s: 'will', m: 'skeptisch', t: 'Some say I stole a deer. Some say I ran after a company of players. I’ve stopped correcting them, the stories are better than the road was.' },
                { s: 'will', t: 'The truth? In Stratford I knew exactly who I would be at forty.' }]),
            frag('greene', 'Did the pamphlet hurt?', [
                { s: 'will', t: 'He can say what he likes about my verses. But “Shake-scene” … it’s my father’s name. It’s all he has left to give me, and now it’s a joke in a shop.' },
                { wenn: 'schweigen', dann: [{ s: 'will', t: 'So I’ll have to make it mean something else.' }] }, { do: { will: 1 } }])] },
        { s: 'will', t: 'Now you. It’s only fair.' },
        { frage: 'why', t: '“Why did *you* leave home, {name}? And what would you go back for?” Answer in your character’s voice. One to three sentences are enough.', hilfe: ['I left because …', 'At home I was always … Here I can …', 'I would go back for …'] },
        { n: 'He listens the way other people eat: with complete attention. You have the feeling that you will meet your own sentence again some day, on a stage.' },
        { s: 'will', m: 'sorge', t: 'I should write home before *Greene* gets there. I’ve started four times. Help me. What do I tell her?' },
        { wahl: [
            { t: 'Tell her about the pamphlet, before others do.', do: { will: 1, flag: 'briefEhrlich' }, dann: [{ s: 'will', t: 'Yes. Better from me. And I’ll make it sound smaller than it is. She’ll notice, of course.' }] },
            { t: 'Tell her you are safe from the plague.', do: { flag: 'briefPest' }, dann: [{ s: 'will', t: 'Am I? … I’ll say I am. That’s not a lie. It’s a *hope in fair handwriting*.' }] },
            { t: 'Send money and few words.', do: { flag: 'briefGeld' }, dann: [{ s: 'will', m: 'skeptisch', t: 'A poet’s wife, and all she gets is arithmetic. But you’re right. They can eat arithmetic.' }] }] },
        { frage: 'letter', gross: true, t: 'Write Will’s letter to Anne (about 4 to 8 sentences). She will probably have it read aloud to her, so others are listening. What does he say? What does he hide? Use at least one thing you learned tonight.', hilfe: ['My dear Anne, …', 'They have closed the … and I …', 'Tell Hamnet that …', 'You may hear that a man called Greene …'] },
        { n: 'He sands the ink, folds the paper, holds it for a while. Then he blows out the candle to save what is left of it.' },
        { karte: 'home' }, { notiz: 'home', buch: ['family', 'john'] },
        { ende: 'a1' }] });
})();
