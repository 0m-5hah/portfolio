/**
 * Every word the Loopi showcases show, kept apart from layout and animation so another site can
 * rewrite them without touching the components. Strings quoted from the app (button labels, feedback
 * headlines) are copied from the preview build captured on 30 Dec 2026; keep them exact.
 */

export interface Caption {
  title: string;
  text: string;
  /** How it's built, for readers who want the engineering. Optional. */
  how?: string;
}

/* ------------------------------------------------------------------ onboarding */

/** Keyed by the film's chapter ids (see data/films.json "onboarding"). */
export const onboarding: Record<string, Caption & { tile: string }> = {
  launch: {
    tile: 'start',
    title: 'The mark draws itself',
    text: 'The launch screen draws the trail from its tail up to Loopi’s feet, and the same stroke carries on into his cowlick.',
  },
  intro: {
    tile: 'start',
    title: 'The i becomes Loopi',
    text: 'The wordmark’s i turns violet. Its stem becomes his body and its dot his head, then he waves and walks to the welcome screen.',
    how: 'His head is exactly the size of the i’s dot, so the hand-off is seamless.',
  },
  lasso: {
    tile: 'welcome',
    title: 'Get started throws a lasso',
    text: 'A rope flies in from off screen, cinches round his waist and yanks him sideways onto the language screen.',
  },
  fall: {
    tile: 'language',
    title: 'The floor gives way',
    text: 'Picking a language drops him one screen down, onto the question of how well you already know it.',
  },
  hook: {
    tile: 'level',
    title: 'The question mark becomes a hook',
    text: 'He pulls the ? out of the heading. Its dot becomes a rope, he whirls it, throws it and hauls the next screen in.',
    how: 'The hook is the real heading glyph, cropped at its stem. It follows his hands every frame.',
  },
  placement: {
    tile: 'level',
    title: 'A few quick questions',
    text: 'Intermediate learners get 3 questions and advanced learners 5. A right answer makes the next one harder, a wrong one easier. Beginners skip this.',
  },
  swing: {
    tile: 'goal',
    title: 'The progress bar becomes a rope',
    text: 'The finished placement bar swings under his weight. He lets go mid-swing and flies to the daily-goal screen.',
    how: 'The swing is a simulated pendulum. A solver picks the release angle so he lands on the next screen, whatever its width.',
  },
  run: {
    tile: 'account',
    title: 'Ordinary steps get a run',
    text: 'Screens without a set piece still get a proper run cycle, one screen across.',
  },
  portal: {
    tile: 'account',
    title: 'Continue as guest opens a portal',
    text: 'No account is needed. A pink portal opens, he sprints at it and dives in head first.',
  },
  home: {
    tile: 'home',
    title: 'Out the other side',
    text: 'He tumbles out of a portal on Home and waves. Placement has already picked where this learner starts.',
  },
};

/** The six screens as they sit in the onboarding's one continuous world (cells from OnboardingFlow). */
export const onboardingTiles = [
  { id: 'start', label: 'Wordmark', x: 0, y: 0 },
  { id: 'welcome', label: 'Welcome', x: 1, y: 0 },
  { id: 'language', label: 'Language', x: 2, y: 0 },
  { id: 'level', label: 'Your level, then placement', x: 2, y: 1 },
  { id: 'goal', label: 'Daily goal', x: 3, y: 1 },
  { id: 'account', label: 'Account', x: 4, y: 1 },
  { id: 'home', label: 'Home', x: 5, y: 0.5 },
] as const;

/** The route between tiles, with the move that makes each hop. */
export const onboardingRoute = [
  { from: 'start', to: 'welcome', move: 'walk', chapter: 'intro' },
  { from: 'welcome', to: 'language', move: 'lasso', chapter: 'lasso' },
  { from: 'language', to: 'level', move: 'fall', chapter: 'fall' },
  { from: 'level', to: 'level', move: 'hook', chapter: 'hook' },
  { from: 'level', to: 'goal', move: 'swing', chapter: 'swing' },
  { from: 'goal', to: 'account', move: 'run', chapter: 'run' },
  { from: 'account', to: 'home', move: 'portal', chapter: 'portal' },
] as const;

/* ------------------------------------------------------------------ picture it */

export interface StoryBeat {
  /** The main button label in the app, exactly. */
  press: string;
  /** What the picture does. */
  picture: string;
  /** The line of real code it stands for (null for "Next", which only changes scene). */
  code: string | null;
}

export interface Story {
  film: string;
  level: string;
  title: string;
  language: string;
  beats: StoryBeat[];
}

export const stories: Story[] = [
  {
    film: 'guide-l1',
    level: 'C# Level 1',
    title: 'Loopi goes shopping',
    language: 'C#',
    beats: [
      { press: 'Pack the apples', picture: 'Three apples go into a box labelled with its type and name.', code: 'int apples = 3;' },
      { press: 'Next', picture: '', code: null },
      { press: 'Sort Milk', picture: 'Text goes in the string box.', code: 'string item = "Milk";' },
      { press: 'Sort 1.20', picture: 'Money goes in the decimal box.', code: 'decimal price = 1.20m;' },
      { press: 'Sort 2', picture: 'A whole number goes in the int box.', code: 'int count = 2;' },
      { press: 'Next', picture: '', code: null },
      { press: 'Scan the milk', picture: 'The till shows 1.20 * 2, then rolls to 2.40.', code: 'decimal total = price * count;' },
      { press: 'Scan the bread', picture: '2.40 rolls away and 4.90 rolls in. The old value is replaced.', code: 'total = total + 2.50m;' },
      { press: 'Next', picture: '', code: null },
      { press: 'Print the receipt', picture: '4.90 lifts off the till and drops into the printer.', code: 'Console.WriteLine($"Total: {total}");' },
    ],
  },
  {
    film: 'guide-l2',
    level: 'C# Level 2',
    title: 'Loopi pays up',
    language: 'C#',
    beats: [
      { press: 'Type 5.00', picture: 'What Loopi types arrives as text, in quotes.', code: 'string typed = Console.ReadLine();' },
      { press: 'Turn it into a number', picture: 'The text card flips into a price tag.', code: 'decimal paid = decimal.Parse(typed);' },
      { press: 'Next', picture: '', code: null },
      { press: 'Check 5.00', picture: '5.00 >= 4.90 answers true, so the change prints.', code: 'bool enough = paid >= total;' },
      { press: 'Try 2.00', picture: 'Same code, new value: false, so the else branch prints “Not enough”.', code: 'else { Console.WriteLine("Not enough"); }' },
      { press: 'Try 4.90', picture: '“Or equal to” matters: 4.90 >= 4.90 is true.', code: 'Console.WriteLine($"Change: {paid - total}");' },
    ],
  },
  {
    film: 'guide-l3',
    level: 'C# Level 3',
    title: 'Soup, again and again',
    language: 'C#',
    beats: [
      { press: 'Run the loop', picture: 'Four cans, one scan per pass. The counter i asks before every pass.', code: 'for (int i = 1; i <= 4; i++) { total += 0.80m; }' },
      { press: 'Next', picture: '', code: null },
      { press: 'Run the loop', picture: 'Loopi buys while he can afford a can, and stops with two still on the belt.', code: 'while (money >= 0.80m) { money -= 0.80m; cans++; }' },
    ],
  },
];

/** One number carried from story to story, each step worked out by the real interpreter in the app's tests. */
export const valueChain = [
  { level: 'Level 1', value: '4.90', note: 'milk and bread at the till' },
  { level: 'Level 2', value: '0.10', note: 'change from 5.00' },
  { level: 'Level 3', value: '3.20', note: 'four cans of soup' },
  { level: 'Level 4', value: '1.90', note: 'milk after a 0.50 discount' },
  { level: 'Level 5', value: '2.50', note: 'bread, looked up by name' },
];

export const worlds = [
  { still: 'world-sale.webp', place: 'The supermarket', course: 'C# basics and Python basics', idea: 'Methods, as a discount machine with two slots' },
  { still: 'world-bus.webp', place: 'The bus depot', course: 'Object-oriented C#', idea: 'One blueprint builds many buses' },
  { still: 'world-noodle.webp', place: 'The noodle bar', course: 'Web APIs with ASP.NET Core', idea: 'A missing semicolon stops the build' },
  { still: 'world-library.webp', place: 'The library', course: 'Python: working with data', idea: 'A dictionary is a drawer for each key' },
  { still: 'world-vending.webp', place: 'The vending machines', course: 'Python: building bigger programs', idea: 'try and except catch a bad selection' },
  { still: 'world-workshop.webp', place: 'The workshop', course: 'How AI works', idea: 'A word machine guesses the next word' },
];

/* ------------------------------------------------------------------ five modes */

export interface Mode {
  id: 'pseudocode' | 'assembly' | 'predict' | 'bug' | 'write';
  film: string;
  /** The name used on learnloopi.com. */
  name: string;
  /** The label inside the app. */
  appName: string;
  /** The weight on the Practice rack, lightest (most help) to heaviest. */
  weight: string;
  /** The rack's own description of the mode. */
  rack: string;
  challenge: string;
  captions: Record<string, string>;
}

export const modes: Mode[] = [
  {
    id: 'pseudocode',
    film: 'mode-plan',
    name: 'Plan the steps',
    appName: 'Plan & Build',
    weight: 'lightest',
    rack: 'Put a plain-English plan in order, then match each step to a line of C#.',
    challenge: '“Pencilling In the Sale Price”: an $80 jacket at 25% off.',
    captions: {
      read: 'The brief, the requirements and the exact output it expects.',
      pick: 'Tap steps to build a plan. Some of them are decoys.',
      wrong: '“The plan doesn’t work yet.” It names the decoy, the step that comes too early and how many are missing. A life goes.',
      fix: 'Edit plan: remove the decoy, add the missing steps, move Display to the end.',
      right: 'The plan is checked by running it. Then each step gets its line of C#.',
      match: 'Matching: tap a line of C# for each step, in order.',
      score: '“Plan and code match!” A reflection question, then the score out of 10.',
    },
  },
  {
    id: 'assembly',
    film: 'mode-order',
    name: 'Put it in order',
    appName: 'Code Assembly',
    weight: 'light',
    rack: 'Arrange real lines of code into a working program, leaving the decoys on the rack.',
    challenge: '“25 Degrees, Two Scales”: convert 25°C to Fahrenheit.',
    captions: {
      read: 'Seven lines on offer. Only three belong.',
      pick: 'One pick is a decoy: celsius * (9 / 5) + 32.',
      wrong: '“Runs, but the logic is wrong.” Loopi ran it: 25C is 57F. Brackets force 9 / 5 first, and two ints divide to 1.',
      fix: 'Undo twice, then pick the formula without brackets.',
      right: '“Correct!” The same picture now shows times, then divide, then add.',
      score: 'A reflection question for the last point, then the score.',
    },
  },
  {
    id: 'predict',
    film: 'mode-predict',
    name: 'Predict the output',
    appName: 'Predict the Output',
    weight: 'medium',
    rack: 'Trace a short program in your head and work out what it prints before running it.',
    challenge: '“Seventeen Shared Out”: what do / and % print?',
    captions: {
      read: 'Four lines print four values. Work them out first.',
      explain: 'Tap a line to explain it: Beginner, Syntax or Developer. It never says what the line prints.',
      wrong: '3.4 is a natural guess. “Not quite”, and a life goes.',
      fix: 'Try again with the remainder in mind.',
      right: '“Correct prediction!” Then 17 muffins shared between 5 plates shows why.',
      score: 'Scored for the right values and the exact text.',
    },
  },
  {
    id: 'bug',
    film: 'mode-bug',
    name: 'Catch the bug',
    appName: 'Find the Bug',
    weight: 'heavy',
    rack: 'Read a broken program, tap the faulty lines, name the kind of fault, and repair them.',
    challenge: '“The Lost Percent”: 1 out of 8 should be 12.5, not 12.',
    captions: {
      read: 'The program prints a whole number where it should print 12.5.',
      pick: 'Flag line 3, say what kind of mistake it is, then edit the part that’s wrong.',
      wrong: '“Right line: line 3 has a bug. Wrong reason: it’s “Logic error”, not “Syntax error”. Your fix works.”',
      fix: 'Change the diagnosis to Logic error.',
      right: '“All bugs fixed!” The fix was checked by running the repaired program.',
      score: 'The corrected program stays explainable, line by line.',
    },
  },
  {
    id: 'write',
    film: 'mode-write',
    name: 'Write it yourself',
    appName: 'Write the Code',
    weight: 'heaviest',
    rack: 'Start from an empty editor with the problem spec and tests, and write the solution.',
    challenge: '“Four Coffees to Go”: $9.99 × 4, to two decimal places.',
    captions: {
      read: 'A spec, requirements and the expected output. The editor starts empty.',
      type: 'Typing in the app’s own code editor, with a keyboard for the course.',
      test: 'Test code is free. The offline checker answers: Line 1 · CS0664, a double literal can’t become a decimal.',
      fix: 'Add the m suffix and write the rest.',
      right: 'Submit runs it against the tests and the rules, such as “don’t hard-code the answer”.',
      score: 'Correct, and scored out of 10.',
    },
  },
];

/* ------------------------------------------------------------------ progression */

export const ranks = [
  { name: 'Beginner', from: 0 },
  { name: 'Novice', from: 900 },
  { name: 'Apprentice', from: 1000 },
  { name: 'Developer', from: 1150 },
  { name: 'Skilled', from: 1300 },
  { name: 'Senior', from: 1450 },
  { name: 'Expert', from: 1600 },
];

/* ------------------------------------------------------------------ mascot */

export const mascotPlaces = [
  { film: 'home', title: 'Home', text: 'He’s never idle. Routines are dealt like a shuffled deck: push-ups, a paper plane, a bug he chases off the laptop, a space battle at night.' },
  { film: 'hidehint', title: 'A challenge', text: 'Sit still for four seconds and he shoves a code row aside to show the hidden Hide button. Leave it and the row springs back and knocks him over.' },
  { film: 'rack', title: 'Practice', text: 'The mode picker is a weight rack. He lifts whatever you pick, and the heavier the mode, the harder he strains.' },
  { film: 'island', title: 'Assessment Centre', text: 'Each course ends on an island. On the first one he’s asleep in a tent, beside a “No camping” sign.' },
];
