/**
 * Emoji-clue movie puzzles. Clues are original; film titles are used only to identify the films.
 * `accept` lists extra spellings that should also count as correct.
 */
export type MoviePuzzle = {
  id: string;
  emoji: string;
  title: string;
  accept?: string[];
  genre: string;
  year: number;
};

export const MOVIES: MoviePuzzle[] = [
  { id: "lion-king", emoji: "🦁👑🌅", title: "The Lion King", genre: "Animated musical", year: 1994 },
  { id: "frozen", emoji: "❄️👸⛄", title: "Frozen", genre: "Animated musical", year: 2013 },
  { id: "titanic", emoji: "🚢🧊💔", title: "Titanic", genre: "Romance / disaster", year: 1997 },
  { id: "jaws", emoji: "🦈🏖️😱", title: "Jaws", genre: "Thriller", year: 1975 },
  { id: "lotr", emoji: "💍🌋🧙‍♂️", title: "The Lord of the Rings", accept: ["lord of the rings", "lotr", "the fellowship of the ring"], genre: "Fantasy adventure", year: 2001 },
  { id: "nemo", emoji: "🐠🔍🌊", title: "Finding Nemo", genre: "Animated adventure", year: 2003 },
  { id: "spiderman", emoji: "🕷️🧑🏙️", title: "Spider-Man", accept: ["spiderman", "spider man"], genre: "Superhero", year: 2002 },
  { id: "jurassic", emoji: "🦖🏝️🧬", title: "Jurassic Park", genre: "Sci-fi adventure", year: 1993 },
  { id: "ghostbusters", emoji: "👻🚫🚐", title: "Ghostbusters", genre: "Comedy / fantasy", year: 1984 },
  { id: "wall-e", emoji: "🤖🌱🗑️", title: "WALL-E", accept: ["walle", "wall e"], genre: "Animated sci-fi", year: 2008 },
  { id: "ratatouille", emoji: "🐀👨‍🍳🇫🇷", title: "Ratatouille", genre: "Animated comedy", year: 2007 },
  { id: "toy-story", emoji: "🤠🚀🧸", title: "Toy Story", genre: "Animated adventure", year: 1995 },
  { id: "charlie", emoji: "🍫🏭🎫", title: "Charlie and the Chocolate Factory", accept: ["willy wonka", "willy wonka and the chocolate factory", "charlie chocolate factory"], genre: "Fantasy family", year: 2005 },
  { id: "aladdin", emoji: "🧞🪔🐒", title: "Aladdin", genre: "Animated musical", year: 1992 },
  { id: "up", emoji: "🏠🎈👴", title: "Up", genre: "Animated adventure", year: 2009 },
  { id: "kfp", emoji: "🐼🥋🍜", title: "Kung Fu Panda", genre: "Animated comedy", year: 2008 },
  { id: "coco", emoji: "🎸💀🌼", title: "Coco", genre: "Animated musical", year: 2017 },
  { id: "cars", emoji: "🚗🏁⚡", title: "Cars", genre: "Animated sports", year: 2006 },
  { id: "harry-potter", emoji: "⚡👓🦉", title: "Harry Potter and the Philosopher's Stone", accept: ["harry potter", "harry potter and the sorcerer's stone", "harry potter and the sorcerers stone"], genre: "Fantasy", year: 2001 },
  { id: "et", emoji: "👽📞🏠", title: "E.T. the Extra-Terrestrial", accept: ["et", "e.t.", "e t", "e.t", "extra terrestrial"], genre: "Sci-fi family", year: 1982 },
  { id: "incredibles", emoji: "🦸‍♂️💥👨‍👩‍👧‍👦", title: "The Incredibles", genre: "Animated superhero", year: 2004 },
  { id: "star-wars", emoji: "🌌⚔️🤖", title: "Star Wars", accept: ["a new hope", "star wars a new hope"], genre: "Space opera", year: 1977 },
  { id: "princess-frog", emoji: "👸🐸🎷", title: "The Princess and the Frog", genre: "Animated musical", year: 2009 },
];
