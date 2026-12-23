**Yes, I would go on after the first generation, without hesitation. After the second, not yet: the second farewell is filler, the third life has no story, and it forgets the first one.**

I played two full lives and a short third, then replayed four big choices the other way.

## Interest curve (1-10)
Character creation 5 → square 8 → washer tin 9 → Mok 10 → the son's letters 10 → pump meeting 9.5 for the words, 4 for the picture → goodbye walk 5 → supper table 10 → life two opens 10 → the forty doors 10 → second farewell **3** → life three **3**.

## Five best moments
1. **The first supper.** Seven neighbours each bring a dish and one sentence about what I did. Then I pack three things and choose what to say about each.
2. **"PLEASE CONFIRM THAT YOU EXIST."** The kite child now keeps the Register: 306 doors, 346 lights.
3. **Cheung's letters,** given away by the smell of orange peel on an envelope.
4. **Mok's dance:** nine seconds on one foot under a jet. Later: "So I asked to be a rumour."
5. **The bucket on Lau.** "Two is a prank. Three is a career."

## Five weakest
1. The second farewell: stock lines, some used twice at one table.
2. "Say goodbye to whoever you like." I asked five people. None had heard about the notice.
3. The biggest scenes (dance, meeting, votes) are paragraphs in a box over two people standing still.
4. Little resistance. The first sensible answer usually works.
5. Time doesn't pass. Life one took two days, the main story of life two took one evening, and I only saw dusk and rain. "On the night" happens while you stand there.

## Did the inheritance give a feeling?
A feeling. Cheung has a grandson because my first character asked a noodle seller a question. The water book I packed fitted a torn page.

Choices carry over too. When I replayed and shut the pipe, life two opened with a bucket whose rope fits your hand, and Ka-yan said, "I carried buckets, after. I was thirteen." The second handover was only a menu.

## What would make a third generation worth it
- Its own question, as good as the forty doors, growing out of how life two ended.
- Memory of both earlier lives, including something only a grandchild could find.
- A second farewell written like the first.
- One problem that talking can't solve, and one cost I can't avoid.

## Fix list
"Still there" means I saw it again, or found the same code, in the newer copy I took for the replays.

**Broken**
1. **Life three rewrites history.** Mend the pump, end life two with "care of", start life three, look at the kettle: the tap "has not worked for years". Ka-yan's kite was never fetched. Cause (from the code): both stories use ending numbers 100/110/120, and `byEnd` in `story2.js` reads life two's 120 as "sold the well". Still there.
2. **Second farewell is placeholder.** Ko and Cheung say the same sentence, so do Tsang and Ka-yan; Mok is "they". Every item gets the same three reasons, even the almond cake. The water book, shoe and ticket can't be passed on. Cause: the stock `DISH` list in `family.js`; "An Address" has no table of its own. Still there.
3. **The bucket won't go on Wan, who sells it.** Hardware shop counter, prompt says "Talk to Wan Sing", press R or right-click him: you get "The pile". Still there.
4. **Heirs get the wrong surname.** Lam Siu-fan's child is offered as "Ka-fai Siu-fan". Still there.
5. **Tracker points at finished errands.** After Mak lends the pole, it leads back to Mak, not the kite. Same with Tsang and the fuse box, and Fung and Szeto.
6. **Bing remembers a bucket that went on Lau.** Only the number of buckets is saved, not whose head. Still there.

**Dull**
1. Give everyone one line after the notice goes up.
2. Stage the dance, the meeting and the vote. A `stage.js` has appeared, but the dance didn't use it in my newer copy.
3. Nothing in the world leads to the next generation. After the ending it says "No quest followed"; the way on is a button in the Family tab. Let Miss Ng come to you.
4. Change the light or weather after sleeping, and make "on the night" wait for one.
5. Nobody at the first supper mentions a shut pipe.

**Polish**
1. Long replies are cut off by the answer buttons with no sign of more. It hid the "346 lights" line and most of the first ending.
2. Camera inside walls or furniture: Lucky Court roof mattress, Fook On lobby.
3. Loading a save opened the character screen, not the city.
4. Bing is "she" at the bad wheel, "he" under Look.

Already fixed in the newer copy: unreadable Past cards, a stranger's figure in the bag. X now switches between a person and a thing behind them.

## What I can't judge
I am a language model reading screenshots and text, with walking automated and time stepped by hand. I can't judge the feel of the controls, frame rate, sound, touch, or real play length. My scores favour the writing.
