# Story audit — Phase 1 (2026-11-28)

> **Phase 2 done (2026-11-28), with the recommended defaults.** Fixed:
>
> - **A** (except A1–A2, which need new pictures; Calamba 1887's Taviel line kept): lines happen where the picture is, use the stop's own story picture (`place`), or people arrive when the story brings them (`hidden`).
> - **B**: letters, poems and memories are labelled and shown on paper (`kind`).
> - **C** and **D**: all fixed.
> - **E1–E4, E6**: fixed. **E5**: left as Dramatized, with a verify note.
> - **F1–F3, F5–F9**: fixed. **F4**: kept, with a verify note.
> - **G**: names moved out of the narration, real disagreements onto "Historians differ" cards; Biarritz keeps Ocampo, whom its quiz asks about.
> - **H** (new people in the pictures) and **A1–A2** wait for Phase 3.
>
> Open items are in `docs/CONTENT_TODO.md`.

**What this is:** a check of all 25 stops (every chapter, narration paragraph, spoken line, fact card and quiz question) for places where the story, the pictures, the dialogue and the dates disagree, or where it doesn't read like one continuous story. **Nothing has been changed yet.** Each problem has an ID (for example `F2`) so you can approve, change or reject it one by one.

**How the game shows a stop (this explains many of the problems):** narration paragraphs can switch to an extra picture (Suez, Luna's studio, the railway…), but **every spoken line is shown on the stop's main picture**, with the figures standing there. So a line that happens somewhere else (on a ship, in a letter, in another city) looks as if it is said in the main picture, to whoever is standing in it.

---

## What already works (keep it)

- **The journey connects.** Each stop ends where the next one begins, and the dates agree between stops (for example, Marseille on 3 July 1887 is the same in Leitmeritz and Calamba 1887; Biarritz's "back to Brussels" leads into Ghent on 5 July 1891).
- **Good callbacks across stops:** the moth and the light (Calamba 1861 → Ateneo poem), the manuscript nearly burnt in Berlin → again in Ghent, Viola's loan → Ventura's gift, the two Taviel de Andrade brothers (guard in 1887, defender in 1896), Father Sánchez (Ateneo teacher → Dapitan water system), Despujol (exiled him in 1892 → meets him again at Montjuïc).
- **The quizzes match the narration**, except one (see `F2`).
- **Where historians disagree, the text says so** instead of picking one side; the `verifyNotes` already list most open questions.

---

## A. Lines shown in the wrong place (the picture doesn't match where the line happens)

| ID  | Stop          | Chapter | Problem                                                                                                                                                                                                          |
| --- | ------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Calamba 1861  | 2–3     | "Nights on the azotea" and the moth story happen **at night, indoors, by a coconut-oil lamp**; the picture is a sunny morning outside the house. (Already in verifyNotes.)                                       |
| A2  | Calamba 1861  | 1       | The chapter is about his **birth**, but the picture shows José as a boy of about six with his mother, pointing at Makiling.                                                                                      |
| A3  | Biñan         | 1       | "I will not cry. Not in front of Paciano" is said **in the classroom, beside the teacher**, the evening before he meets the teacher. Paciano is not in the picture.                                              |
| A4  | Ateneo        | 1       | The talk about using the name Rizal (with Paciano, who is not shown) happens **outside the Ateneo, beside a Jesuit**, before José has even applied. It looks as if he is asking the Jesuit.                      |
| A5  | Ateneo        | 4       | The prison visit to his mother ("You will be free within three months, Inay") is shown **outside the Ateneo**; she was jailed in Santa Cruz, Laguna.                                                             |
| A6  | Barcelona     | 1–2     | The secret departure from Manila and "The Suez Canal!" are said **on the Rambla in Barcelona**, beside a Barcelona gentleman, before Rizal has arrived.                                                          |
| A7  | Paris 1885    | 3       | The joking with Juan Luna in **his painting studio** is shown in **de Wecker's eye clinic**, with de Wecker standing next to Rizal.                                                                              |
| A8  | Heidelberg    | 1       | "Check. And, I believe, mate" (the chess club) is said **alone on the riverbank**.                                                                                                                               |
| A9  | Berlin        | 1–2     | **Viola stands in the print works from the first chapter**, but he only arrives in chapter 3 (December 1886). The "bread again" line from his cheap room is said in the print works.                             |
| A10 | Brussels      | 4       | Chapter 4 happens **in Madrid** (Retana, the duel, the vote); the lines are said in the Brussels boarding-house room.                                                                                            |
| A11 | Manila 1892   | 1, 2, 4 | Every line is said at the **night meeting of La Liga in Tondo**, with the members standing round, including "Room 22 at the Hotel Oriente" (ch. 1), the trip north (ch. 2) and the arrest at Malacañang (ch. 4). |
| A12 | Dapitan       | 1–2     | His **arrival** line is said at his Talisay school, with pupils, **before he bought Talisay** (ch. 2). The lottery line speaks to Carnicero, who is not in the picture.                                          |
| A13 | Fort Santiago | 1–2     | "War has begun at home…" (on the cruiser in Manila Bay) and the arrest at sea are said **inside the Fort Santiago cell**, before he is arrested.                                                                 |
| A14 | USA           | 1       | The quarantine line (on the ship in San Francisco Bay) is said on the Nevada railway platform. Minor.                                                                                                            |

**Ways to fix (choose per item):**

- (a) **Let a line use a chapter's extra picture.** This needs a small engine change, and the extra pictures have no moving figures or bubbles; the line would show in the text box.
- (b) **Make the main picture fit.** Remove figures who shouldn't be there yet (for example, Viola until chapter 3 in Berlin; pupils until chapter 2 in Dapitan). This needs an engine change: actors that appear or leave per chapter.
- (c) **Rewrite or move the line** so it fits where it is shown.
- (d) **Show it as a letter or memory** (see section B).

---

## B. Letters and memories shown as conversation

These people are "off scene": their words appear in the text box, but the story never says they come in a letter or from memory, so it reads like a conversation with someone who isn't there.

| ID  | Stop                 | Line                                                                                                          |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| B1  | Ateneo ch. 1         | Paciano: "Because the name Mercado is watched…"                                                               |
| B2  | Ateneo ch. 4         | Teodora (in prison): "Then study, my son…"                                                                    |
| B3  | Santo Tomas ch. 1, 4 | Teodora: "Do not go back to Manila…"; Paciano: "Finish your studies in Spain…"                                |
| B4  | Barcelona ch. 4      | Paciano: "Stay in Spain, José…" (this was a letter; the narration says so)                                    |
| B5  | Heidelberg ch. 4     | Rizal's first letter to Blumentritt and Blumentritt's reply are shown as two people talking on the riverbank. |
| B6  | Madrid ch. 4         | Luna's toast at the banquet: Luna is "off", and Rizal gives his speech outside the university at dusk.        |
| B7  | Hong Kong ch. 4      | The letters "To be opened after my death" are spoken aloud in the street beside his mother.                   |
| B8  | Fort Santiago ch. 4  | Mi Último Adiós, a **secret** poem hidden in a stove, is recited aloud in the cell.                           |

**Proposal:** add a **"Letter"** label (and "Remembered" where it is a memory) next to Recorded/Dramatized, show these lines on a paper card instead of a speech bubble, and say in the narration that it is a letter.

---

## C. Paragraphs out of order

Several chapters end with an extra paragraph that **goes back in time** after the chapter has already moved on. It reads as if it was added to reach the word count.

| ID  | Stop / chapter                                                    | What happens                                                                                  |
| --- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| C1  | Barcelona ch. 2                                                   | Reaches Barcelona, then goes back to Marseille and the Château d'If.                          |
| C2  | Paris 1885 ch. 4                                                  | Leaves for Heidelberg, then goes back to visiting Paris museums.                              |
| C3  | Heidelberg ch. 4                                                  | Leaves for Leipzig, then gives Blumentritt's biography.                                       |
| C4  | Leitmeritz ch. 4                                                  | Sails home from Marseille on 3 July, then goes back to Rome on 29 June.                       |
| C5  | Calamba 1887 ch. 4                                                | Sails for Hong Kong, then goes back to opening a gymnasium in Calamba.                        |
| C6  | Tokyo ch. 1                                                       | Arrives in Japan and moves into the Legation, then goes back to Hong Kong's schools.          |
| C7  | Ghent ch. 4                                                       | Sails for Hong Kong, then goes back to how the Fili was smuggled.                             |
| C8  | Hong Kong ch. 4                                                   | "His friends begged him not to go" appears twice (paragraphs 1 and 3).                        |
| C9  | Manila 1892 ch. 4                                                 | Arrives in Dapitan, then goes back to the leaflets found in the bedding.                      |
| C10 | Fort Santiago ch. 2                                               | Reaches Fort Santiago, then goes back to Montjuïc ("held only a few hours").                  |
| C11 | Bagumbayan ch. 3                                                  | The search for the grave is told in paragraph 2, then again in paragraph 3.                   |
| C12 | Berlin ch. 1, Paris 1889 ch. 2 & 4, USA ch. 1, Wilhelmsfeld ch. 4 | Smaller cases: a background fact added at the end of the chapter instead of where it belongs. |

**Proposal:** work each extra paragraph into the right place in the chapter (same facts, no new history). The validator already warns that Wilhelmsfeld ch. 4 and Ghent ch. 4 have 4 paragraphs.

---

## D. Told twice (repeated between stops)

| ID  | What                                                                 | Where                                                         |
| --- | -------------------------------------------------------------------- | ------------------------------------------------------------- |
| D1  | The secret departure on 3 May 1882, with the same Manila Bay picture | Santo Tomas ch. 4 **and** Barcelona ch. 1                     |
| D2  | Money sent through a cousin so the estate's managers would not know  | Barcelona ch. 1 **and** Madrid ch. 2                          |
| D3  | What "Noli Me Tangere" means (Latin, Gospel of John)                 | Wilhelmsfeld ch. 3 **and** Berlin ch. 4                       |
| D4  | Back to Heidelberg → first letter to Blumentritt → Leipzig           | Heidelberg ch. 4 **and** Wilhelmsfeld ch. 4 (see `F5`)        |
| D5  | Blumentritt's background                                             | Heidelberg ch. 4 **and** Leitmeritz ch. 1–2                   |
| D6  | "Ten years later the United States would rule the Philippines"       | USA ch. 3 **and** ch. 4                                       |
| D7  | "I won't cry" lines                                                  | Calamba 1861 ch. 4 **and** Biñan ch. 1 (almost the same line) |

**Proposal:** tell each event once, in the stop where it happens, and use a short callback in the other stop.

---

## E. Who is speaking: dramatized lines that add claims

These are labelled "Dramatized", but they add something the narration and the sources don't say.

| ID  | Stop                | Line                                                                    | Problem                                                                                                                                                                                                                                          |
| --- | ------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | Ateneo ch. 2–3      | "Give me one month, Father." / "One month, Father. Just as I promised." | The **promise is invented**; the sources only say he became emperor within a month. The line is also given to "Jesuit teacher" (his teacher, Father Bech), but the priest who doubted him was the one who refused him at the door (the prefect). |
| E2  | Biñan ch. 4         | Teacher: "Study hard in Manila."                                        | In December 1870 **nobody had decided on Manila** yet (that was 1872).                                                                                                                                                                           |
| E3  | Paris 1889 ch. 2    | Luna: "Indios, they call us. Fine. Then let us be the bravest indios…"  | The narration says **Rizal** proposed the idea; the line gives it to Luna.                                                                                                                                                                       |
| E4  | Dapitan ch. 2       | "Carnicero, put away the band. Bring me a map of Talisay."              | He bought Talisay _with_ the winnings; a "map of Talisay" is invented and confusing.                                                                                                                                                             |
| E5  | Fort Santiago ch. 3 | "Where is the leader who gives no orders…?"                             | It sounds like his written defence. If it is a quotation, it should be marked **Recorded** with its source; if not, reword it.                                                                                                                   |
| E6  | Manila 1892 ch. 1   | "Seven years of exile"                                                  | Wrong: he left in February 1888 and came back in June 1892 (about 4 years). See `F3`.                                                                                                                                                            |

---

## F. Facts that contradict each other

| ID  | Where                     | Problem                                                                                                                                                                                              | Suggested fix (to confirm against the sources)                                                                                                                     |
| --- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | Berlin ch. 2              | "**Five years** of work, written in Madrid, Paris, Heidelberg, Wilhelmsfeld and Berlin". Madrid says he began the novel near the end of 1884; Wilhelmsfeld says it "had been growing for two years". | "Two years of work" (end of 1884 → early 1887).                                                                                                                    |
| F2  | Tokyo ch. 4               | "his **month** in Japan". Chapter 1 and the quiz say **about six weeks** (28 Feb – 13 Apr).                                                                                                          | "his weeks in Japan" (check Craig's wording).                                                                                                                      |
| F3  | Manila 1892 ch. 1 (line)  | "Seven years of exile".                                                                                                                                                                              | "Four years away" or simply "Back in Manila".                                                                                                                      |
| F4  | Calamba 1887 ch. 1        | "in **seven** months he earned about five thousand pesos". He was home from 8 August 1887 to 3 February 1888, about six months.                                                                      | Check Craig. If Craig says seven, keep it and add a verify note.                                                                                                   |
| F5  | Heidelberg → Wilhelmsfeld | **The order of the journey goes backwards.** The Heidelberg stop runs from February to August and ends with him leaving for Leipzig. The next stop, Wilhelmsfeld, goes back to April.                | Either end Heidelberg in spring ("he went up into the hills") and move the Blumentritt letter and Leipzig to Wilhelmsfeld ch. 4, or swap what the two stops cover. |
| F6  | USA ch. 4                 | "In an essay written in 1889, Rizal **had already** wondered…" while the story is in May 1888.                                                                                                       | "A year later, in an essay, he would wonder…"                                                                                                                      |
| F7  | Fort Santiago ch. 4       | The stove was "a gift he had once received in Paris"; the verify notes say Craig names a Dapitan schoolboy.                                                                                          | Leave out where the stove came from until it is checked.                                                                                                           |
| F8  | Fort Santiago ch. 2       | "On 3 October the ship reached Barcelona, and Rizal was held in the castle of Montjuïc", then "held only a few hours". Usually told: kept on board until 6 October, then a few hours at Montjuïc.    | Check the dates (Zaide) and tell it once, in order.                                                                                                                |
| F9  | Santo Tomas               | Speaker name "José Rizal (age 18)" is used for ages 16 to 20.                                                                                                                                        | "José Rizal (student)"                                                                                                                                             |

---

## G. The narrator's voice

- **Naming sources inside the story** breaks the storytelling: 39 times in 20 stops ("Craig writes…", "Russell and Rodriguez describe…", "the historian James Sobredo quotes…", Manila 1892 names Craig 5 times). It reads like a report, not a story.
  - **Proposal:** keep the sources, but move "who says so" and "historians disagree" into the **fact card** at the end of the chapter, or a small "Historians differ" note. The narration then tells what happened. The disagreements stay; the quizzes that teach them still work.
- **Openings and endings:** most chapters start with a date and a fact, not a scene. A storytelling pass would open each chapter on the place, the time and who is there (all from the sources), and close each stop with a line that leads into the next.

---

## H. Too little dialogue, and many people talking to themselves

- Stops have only 4–9 spoken lines for 600+ words of narration. USA, London, Brussels, Leipzig and Bagumbayan have 4.
- **Rizal is alone in the picture at 7 stops** (Heidelberg, Leipzig, USA, London, Brussels, Fort Santiago, plus the solo chapters elsewhere). So he speaks to no one.
- The narration already names people who could share those scenes, all from the sources:

| Stop          | Who                                          |
| ------------- | -------------------------------------------- |
| London        | the Becketts, Regidor, Dr. Rost              |
| Brussels      | the Jacoby sisters                           |
| Heidelberg    | his law-student housemates, Professor Becker |
| USA           | Tetcho Suehiro                               |
| Fort Santiago | Luis Taviel de Andrade                       |
| Dapitan       | Carnicero, Father Sánchez, Josephine Bracken |
| Hong Kong     | Dr. Márquez, Basa                            |
| Calamba 1887  | José Taviel de Andrade                       |

Adding any of them means **new figures in the pictures** (Phase 3) and new dramatized lines kept within what the narration says.

---

## I. Pictures vs. time of day (smaller)

- **Calamba 1861:** a morning picture for night chapters (see `A1`).
- **Heidelberg:** a spring picture; chapter 1 is his arrival in February. This is minor; the picture fits chapters 2–4.
- **The picture file years** (calamba_1864, ust_1879, dapitan_1893) **are not shown to students**: the place label shows the stop's year. No change needed.

---

## Decisions needed before Phase 2

1. **Lines in the wrong place (A):** which fix do you prefer by default? I recommend:
   - (b) people appear only when they arrive (Berlin, Dapitan);
   - (d) letters shown as letters;
   - (c) rewriting the line to fit for the rest;
   - (a) a line using an extra picture only where nothing else works (Manila 1892, Fort Santiago ch. 1–2, Barcelona ch. 1–2).
2. **Letters (B):** add a "Letter" label and a paper-card look?
3. **Sources in the narration (G):** move them into the fact cards and "Historians differ" notes?
4. **Heidelberg/Wilhelmsfeld order (F5):** end Heidelberg in spring and let Wilhelmsfeld carry the summer, the Blumentritt letter and Leipzig?
5. **New people in the pictures (H):** yes (Phase 3, art plus lines), or keep the current figures for now?
6. **Every `F` and `E` fix** must be checked against the cited book before it goes in. Your team marks each one as confirmed; I only change what is confirmed or clearly an internal contradiction (F1, F2, F3, F6, F9, C8, C11).
