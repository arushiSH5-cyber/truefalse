/** A quick true-or-false game: general-knowledge statements, some that sound false but are true
 * and some that sound true but are false. Built in, so it works offline and costs no AI calls. */

export interface QuizItem {
  claim: string;
  answer: boolean;
  why: string;
  source: string;
  url: string;
}

export const QUIZ: QuizItem[] = [
  {
    claim: "Octopuses have three hearts.",
    answer: true,
    why: "Two hearts pump blood to the gills and one pumps it to the rest of the body.",
    source: "Wikipedia: Octopus",
    url: "https://en.wikipedia.org/wiki/Octopus",
  },
  {
    claim: "Lightning never strikes the same place twice.",
    answer: false,
    why: "Tall buildings get hit again and again. The Empire State Building is struck about 20 times a year.",
    source: "Wikipedia: Lightning",
    url: "https://en.wikipedia.org/wiki/Lightning",
  },
  {
    claim: "A day on Venus is longer than a year on Venus.",
    answer: true,
    why: "Venus takes about 243 Earth days to spin once, but only about 225 days to go around the Sun.",
    source: "Wikipedia: Venus",
    url: "https://en.wikipedia.org/wiki/Venus",
  },
  {
    claim: "Goldfish only remember things for 3 seconds.",
    answer: false,
    why: "Studies show goldfish can remember things for months.",
    source: "Wikipedia: Goldfish",
    url: "https://en.wikipedia.org/wiki/Goldfish",
  },
  {
    claim: "Bats are blind.",
    answer: false,
    why: "All bats can see. Many also use echoes to find their way in the dark.",
    source: "Wikipedia: Bat",
    url: "https://en.wikipedia.org/wiki/Bat",
  },
  {
    claim: "Bananas are berries.",
    answer: true,
    why: "To a botanist, a banana counts as a berry.",
    source: "Wikipedia: Banana",
    url: "https://en.wikipedia.org/wiki/Banana",
  },
  {
    claim: "Strawberries are berries.",
    answer: false,
    why: "Surprise: to a botanist, a strawberry is not a true berry.",
    source: "Wikipedia: Strawberry",
    url: "https://en.wikipedia.org/wiki/Strawberry",
  },
  {
    claim: "You can see the Great Wall of China from space with your bare eyes.",
    answer: false,
    why: "The wall is long but very thin, and about the same color as the land around it.",
    source: "Wikipedia: Great Wall of China",
    url: "https://en.wikipedia.org/wiki/Great_Wall_of_China",
  },
  {
    claim: "Water boils at a lower temperature on top of a mountain.",
    answer: true,
    why: "There is less air pressure up high, so water boils before it reaches 100 °C.",
    source: "Wikipedia: Boiling point",
    url: "https://en.wikipedia.org/wiki/Boiling_point",
  },
  {
    claim: "Mount Everest is the highest mountain above sea level.",
    answer: true,
    why: "Its peak is about 8,849 meters above sea level, higher than any other.",
    source: "Wikipedia: Mount Everest",
    url: "https://en.wikipedia.org/wiki/Mount_Everest",
  },
  {
    claim: "Sound travels faster in water than in air.",
    answer: true,
    why: "Sound moves about four times faster in water.",
    source: "Wikipedia: Speed of sound",
    url: "https://en.wikipedia.org/wiki/Speed_of_sound",
  },
  {
    claim: "Cracking your knuckles gives you arthritis.",
    answer: false,
    why: "Studies have found no link. The pop is just gas bubbles in the joint.",
    source: "Wikipedia: Cracking joints",
    url: "https://en.wikipedia.org/wiki/Cracking_joints",
  },
  {
    claim: "The Sahara is the biggest desert on Earth.",
    answer: false,
    why: "Antarctica is bigger. A desert just means very little rain or snow. The Sahara is the biggest hot desert.",
    source: "Wikipedia: Desert",
    url: "https://en.wikipedia.org/wiki/Desert",
  },
  {
    claim: "Old church windows are thicker at the bottom because glass slowly flows down.",
    answer: false,
    why: "Glass doesn't flow like that. Old glass was just made unevenly, and builders often put the thick side down.",
    source: "Wikipedia: Glass",
    url: "https://en.wikipedia.org/wiki/Glass",
  },
  {
    claim: "Australia is wider than the Moon.",
    answer: true,
    why: "Australia is about 4,000 km wide. The Moon is about 3,475 km across.",
    source: "Wikipedia: Moon",
    url: "https://en.wikipedia.org/wiki/Moon",
  },
];

/** A shuffled round of `n` questions. */
export function quizRound(n = 10): QuizItem[] {
  const a = [...QUIZ];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
