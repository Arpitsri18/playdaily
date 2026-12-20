/**
 * Original general-knowledge questions (written for this site).
 * `correct` is placed at a varied position automatically so answers aren't predictable.
 * To add questions: append to RAW. Aim for one clearly correct, verifiable answer.
 */
export type Question = { id: string; text: string; options: string[]; answer: number };

type Raw = [text: string, correct: string, wrong: [string, string, string]];

const RAW: Raw[] = [
  ["Which planet is known as the Red Planet?", "Mars", ["Venus", "Jupiter", "Mercury"]],
  ["How many continents are there on Earth?", "7", ["5", "6", "8"]],
  ["What is the capital city of Australia?", "Canberra", ["Sydney", "Melbourne", "Perth"]],
  ["Which gas do plants absorb from the air for photosynthesis?", "Carbon dioxide", ["Oxygen", "Nitrogen", "Helium"]],
  ["Which is the largest ocean on Earth?", "Pacific Ocean", ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean"]],
  ["How many players does one football (soccer) team have on the pitch?", "11", ["9", "10", "12"]],
  ["Who painted the Mona Lisa?", "Leonardo da Vinci", ["Michelangelo", "Vincent van Gogh", "Pablo Picasso"]],
  ["What is the chemical symbol for gold?", "Au", ["Ag", "Gd", "Go"]],
  ["What is the hardest naturally occurring substance?", "Diamond", ["Quartz", "Iron", "Granite"]],
  ["How many sides does a hexagon have?", "6", ["5", "7", "8"]],
  ["What is the smallest prime number?", "2", ["0", "1", "3"]],
  ["Which is the largest living animal on Earth?", "Blue whale", ["African elephant", "Great white shark", "Giraffe"]],
  ["In which sport would you perform a slam dunk?", "Basketball", ["Volleyball", "Tennis", "Cricket"]],
  ["At what temperature does water freeze in degrees Fahrenheit?", "32°F", ["0°F", "100°F", "12°F"]],
  ["Which planet is famous for its bright rings?", "Saturn", ["Mars", "Mercury", "Earth"]],
  ["What is the capital city of Japan?", "Tokyo", ["Osaka", "Kyoto", "Seoul"]],
  ["Which organ pumps blood around the human body?", "Heart", ["Liver", "Lungs", "Kidney"]],
  ["How many strings does a standard guitar have?", "6", ["4", "5", "8"]],
  ["Which country gave the Statue of Liberty to the United States?", "France", ["Spain", "Italy", "United Kingdom"]],
  ["What is the chemical formula of table salt?", "NaCl", ["KCl", "H2O", "CO2"]],
  ["Who wrote the play Romeo and Juliet?", "William Shakespeare", ["Charles Dickens", "Jane Austen", "Mark Twain"]],
  ["Which is the largest country in the world by area?", "Russia", ["Canada", "China", "United States"]],
  ["How many minutes are there in one full day?", "1,440", ["1,200", "1,640", "2,400"]],
  ["Which Indian festival is known as the Festival of Lights?", "Diwali", ["Holi", "Eid", "Pongal"]],
  ["Which metal is liquid at normal room temperature?", "Mercury", ["Iron", "Copper", "Aluminium"]],
  ["What is the square root of 144?", "12", ["10", "14", "16"]],
  ["In which year did humans first land on the Moon?", "1969", ["1959", "1972", "1981"]],
  ["What is the capital city of Canada?", "Ottawa", ["Toronto", "Vancouver", "Montreal"]],
  ["Which vitamin does your skin make when exposed to sunlight?", "Vitamin D", ["Vitamin C", "Vitamin B12", "Vitamin K"]],
  ["How many rings are there in the Olympic symbol?", "5", ["4", "6", "7"]],
  ["Which sea creature has eight arms?", "Octopus", ["Squid", "Jellyfish", "Starfish"]],
  ["What is the tallest land animal?", "Giraffe", ["Elephant", "Ostrich", "Camel"]],
  ["Which fruit is the main ingredient of guacamole?", "Avocado", ["Mango", "Lime", "Banana"]],
];

export const QUESTIONS: Question[] = RAW.map(([text, correct, wrong], i) => {
  const pos = i % 4; // vary where the right answer appears
  const options = [...wrong];
  options.splice(pos, 0, correct);
  return { id: `q${i + 1}`, text, options, answer: pos };
});
