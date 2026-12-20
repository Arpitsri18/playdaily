/** Search-focused copy for the game pages. Only claims what the game actually does. */
export type GamePageContent = {
  seoTitle: string;
  seoDescription: string;
  about: string[];
  tips: string[];
  faq: { q: string; a: string }[];
};

export const GAME_CONTENT: Record<string, GamePageContent> = {
  "daily-brain-quiz": {
    seoTitle: "Daily Brain Quiz: 5 New Trivia Questions",
    seoDescription: "Test your general knowledge with five fresh trivia questions every day, the same for everyone. Free daily quiz with a shareable score and no sign-up.",
    about: [
      "Every day brings a new set of five general-knowledge questions covering geography, science, sport, culture and everyday maths. The quiz is picked from the date, so everyone playing on the same calendar date gets the same five questions, which makes it easy to compare scores with friends and family.",
      "All questions are written for this site. You see straight away whether each answer was right, and at the end you get a score and a coloured grid (green for correct, red for wrong) that you can share without giving away the answers.",
    ],
    tips: ["Read all four options before choosing; two are often obviously wrong, which makes the rest easier.", "Trust your first instinct on questions you half-know: second-guessing is where most points are lost.", "Share your grid and challenge a friend to beat it, since you both get the same questions."],
    faq: [
      { q: "When does a new quiz appear?", a: "At midnight on your device's clock. The quiz for a date is the same for everyone who plays on that date." },
      { q: "Can I play more than once a day?", a: "Yes. After your first attempt you can replay for practice, but your recorded score for the day stays as your first attempt." },
      { q: "Is there a time limit?", a: "No. Take as long as you like on each question." },
      { q: "Do I need an account?", a: "No. Your result is saved in your own browser, so it won't appear on another device or after clearing site data." },
      { q: "Are the questions original?", a: "Yes. They are written for this site and not copied from other quizzes." },
    ],
  },
  "memory-match": {
    seoTitle: "Memory Match: Free Card Matching Game",
    seoDescription: "Flip cards, find the matching pairs and beat your best score. A free memory game with three difficulty levels. No sign-up, works on phones and desktops.",
    about: [
      "Memory Match is the classic pairs game: every card hides a symbol, and each symbol appears twice. Flip two cards per turn; if they match they stay face up, and if not they flip back so you have to remember where they were.",
      "There are three levels: Easy has 6 pairs, Medium has 8 and Hard has 12. Your score is the number of moves you take to clear the board, with time as the tie-breaker, and your best result for each level is saved on your device.",
    ],
    tips: ["Work through the board systematically at first so every card gets seen once.", "Say the positions of the symbols you've seen to yourself, for example \"row two, third card\".", "Don't rush: only moves are scored first, so a slow, accurate game beats a fast, sloppy one."],
    faq: [
      { q: "How is the best score decided?", a: "Fewer moves is better. If two games have the same number of moves, the faster one wins." },
      { q: "Where are my best scores stored?", a: "In your browser on this device. They are not uploaded, so they won't follow you to another device." },
      { q: "Can I change the difficulty during a game?", a: "Use Change difficulty to go back to the level picker, or Restart for a fresh shuffle on the same level." },
      { q: "Does the game work on mobile?", a: "Yes. The board scales to your screen and cards are large enough to tap comfortably." },
    ],
  },
  "guess-the-movie": {
    seoTitle: "Guess the Movie: Daily Emoji Puzzle",
    seoDescription: "Decode the emoji clues and name the film in six guesses. A new movie puzzle every day with unlockable hints and a spoiler-free shareable result.",
    about: [
      "Each day shows a short string of emoji that describes a well-known film. Type the title you think it is; you have six guesses. Wrong guesses unlock hints one at a time: first the genre, then the release year, then a letter-count pattern of the title.",
      "Spelling doesn't need to be perfect. Capital letters, punctuation and a leading \"The\" are ignored, and some films also accept a common alternative title. Your result is saved on your device, and the share button creates a green-and-red grid that doesn't reveal the answer.",
    ],
    tips: ["Look for the most literal reading first: the emoji usually point at a character, a place or a key object.", "Use the genre and year hints to rule out films from the wrong era.", "Guess a title even if you're unsure: a wrong guess costs one attempt but unlocks a hint."],
    faq: [
      { q: "How many guesses do I get?", a: "Six per puzzle. After the sixth wrong guess the answer is revealed." },
      { q: "Do I have to spell the title exactly?", a: "No. Case, punctuation and a leading \"The\" are ignored, but the words themselves need to match." },
      { q: "Is the puzzle the same for everyone?", a: "Yes. The puzzle is chosen from the date, so everyone playing on the same date gets the same film." },
      { q: "Can puzzles repeat?", a: "Possibly. The puzzle bank is limited for now and we add more over time." },
      { q: "What does the shared grid show?", a: "One square per guess: green for the correct guess and red for wrong ones. It never shows the title." },
    ],
  },
};
