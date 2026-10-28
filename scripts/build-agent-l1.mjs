// Writes client/src/data/projects/agent-l1-full-command.json from the confirmed
// outline (docs/ai-studio/g6-8/l1-outline.md, draft 2). Prompts come from the lab
// config so the recordings and the lesson can't drift. This file is the source:
// edit it, then `node scripts/build-agent-l1.mjs`, never the JSON by hand.
import { writeFileSync } from "node:fs";

const LOOP = "Write one quiz question for 7th graders about photosynthesis, with one clear answer. Just the question, under 20 words.";
const CHECK = "How many raw materials do leaves combine to make sugar? Answer with a number, then name them.";
const GAS = "Which gas do leaves take in to make food? Answer in one sentence.";
const ROOTS = "What do roots take in from the soil to help a plant make food? Answer in one sentence.";
const q = (s) => JSON.stringify(s);

const opt = (label, correct, feedback, misconception) =>
  correct ? { label, correct: true, feedback } : { label, correct: false, feedback, misconception };

const lesson = {
  id: "agent-l1-full-command",
  status: "published",
  title: "Ask It Anything",
  // Not a repeat of the onboarding kicker, which already asks the trust question.
  subtitle: "Send your first prompt from Python, ask it three times, and catch the AI being wrong.",
  thumbnail: "/demo/qm/m7-l1-thumb.webp",
  ageBand: "6-8",
  estimatedMinutes: 45,
  sidebarMode: "codeLab",
  quickCheck: "gate",
  outputInRail: true,
  outcomes: {
    skills: [
      "Send a prompt from Python with await ai.ask and print the reply",
      "Send the same prompt three times in a loop and compare the replies",
      "Check an AI reply against a chapter: right, wrong, or the book doesn't say",
    ],
    concepts: ["A prompt", "The same prompt can give different replies", "An AI doesn't warn you when it's wrong"],
    tools: ["Python", "classlab.ai", "ClassLab workspace"],
  },
  tasks: [
    {
      id: "qm1-meet",
      // The lesson's own intro, like the live lessons (Blip "The Crate",
      // Doodle "Become the tester"): its story pictures, then today's question
      // with today's jobs. Never the module map.
      title: "Friday's quiz",
      stepType: "story",
      whatYoullLearn: "Ms. Carter's problem, and today's question",
      estimatedMinutes: 3,
      conceptIds: ["ai-engineering"],
      instructions: "Read Ms. Carter's story and today's question.",
      theory: {
        title: "Friday's quiz",
        body: "Ms. Carter writes every quiz by hand. Today your code asks an AI for help.",
        beats: [
          {
            type: "story",
            image: "/demo/qm/m7-l1-o1.webp",
            imageFit: "contain",
            imageBg: "#2b2219",
            imageDescription: "Ms. Carter at her kitchen table on a Thursday night, writing quiz questions by hand next to a tall stack of papers.",
            // Same picture as onboarding slide 1 (the live lessons reuse theirs),
            // new words so the child isn't reading the same line twice.
            caption: "Thursday night. Friday's quiz still isn't **written**.",
            say: "Ms. Carter would love some help.",
          },
          {
            type: "story",
            image: "/demo/qm/m7-l1-o2.webp",
            imageFit: "contain",
            imageBg: "#1c2433",
            imageDescription: "A student coding on a laptop at home in the evening.",
            caption: "Your job today: get **your code** talking to an AI.",
            say: "You have written a lot of code. This is the first time it talks to an AI.",
          },
          {
            type: "story",
            say: "Your code asks the AI. Then you check what it says against your chapter.",
            explainer: {
              term: "❓ Today's question",
              text: "Can my code talk to an AI, and can I trust what it says?",
              diagram: "qm-l1-today",
            },
            teacherNote: "Ask for a guess on the question before moving on. There is no right answer yet.",
          },
        ],
      },
    },
    {
      id: "qm1-guess-first",
      title: "Guess first",
      stepType: "unplugged",
      whatYoullLearn: "Write a quiz question yourself, then guess what the AI will do",
      estimatedMinutes: 4,
      conceptIds: ["ai-engineering"],
      instructions: "Paper and a pen. Write one question, compare, then write your guess.",
      theory: {
        title: "Guess first",
        body: "You and your teacher each write a quiz question. Then guess what the AI will do.",
        beats: [
          {
            type: "unplugged",
            explainer: {
              term: "One question each",
              text: "You and your teacher each write one quiz question about how plants make food.",
              points: ["Don't show each other yet."],
              diagram: "qm-two-cards",
            },
            teacherNote: "Write yours honestly and quickly. No paper? Each say it aloud.",
          },
          {
            type: "unplugged",
            explainer: {
              term: "Same question?",
              text: "Read them aloud. Did you write the same one?",
              diagram: "qm-same-question",
            },
          },
          {
            type: "unplugged",
            explainer: {
              term: "Your guess",
              text: "Write **same** or **different** on your paper. Keep it for later.",
              diagram: "qm-guess-box",
            },
            teacherNote: "Running late? Say the guess aloud instead of writing it.",
          },
        ],
      },
    },
    {
      id: "qm1-first-prompt",
      title: "Your first prompt",
      stepType: "guided",
      whatYoullLearn: "Send a prompt from Python with await, and print the reply",
      estimatedMinutes: 7,
      conceptIds: ["ai-engineering"],
      language: "python",
      agentPanel: "request",
      teacherKey: { teaches: "Your code sends a prompt to an AI with await, and keeps the reply." },
      instructions: "Tap a prompt card below. Add the await ai.ask line. Run. Then run the other card.",
      starterCode: "from classlab import ai\n\nprompt = \"\"\n# send the prompt and keep the reply in answer\n\nprint(\"Quiz Master:\", answer)\n",
      intendedSolution: `from classlab import ai\n\nprompt = ${q(GAS)}\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`,
      validator: "require_call:ask && stdout_regex:Quiz Master:? (?!<coroutine)\\S",
      failHint: "Your line needs three parts: answer =, await, ai.ask(prompt).",
      cta: { action: "open-editor", label: "Open qm1-first-prompt.py" },
      theory: {
        title: "Your first prompt",
        body: "Your code sends words to an AI and keeps the reply.",
        beats: [
          {
            type: "concept",
            explainer: {
              term: "A prompt",
              text: "Your code sends words to an AI. Those words are your **prompt**, like \"What do roots do?\"",
              diagram: "qm-prompt-flow",
            },
          },
          {
            type: "concept",
            explainer: {
              term: "Send it with await",
              text: "In Python, `ai.ask` does nothing until you `await` it.",
              diagram: "qm-await-arrows",
            },
          },
          {
            type: "concept",
            explainer: {
              term: "Your turn",
              text: "Use the prompt cards on the board.",
              points: [
                "Tap a prompt card on the board. It fills in your prompt line.",
                "Write the line that sends it: answer = await ai.ask(prompt)",
                "Run. Then tap the other card and Run again.",
              ],
            },
            teacherNote: "Live AI is off in this build. Each card replays a real recorded reply to its exact words only. Note: await at the top of the file works here in ClassLab; in a normal Python file it must be inside an async function.",
          },
        ],
      },
    },
    {
      id: "qm1-ask-again",
      title: "Ask it again",
      stepType: "practice",
      whatYoullLearn: "Send the same prompt three times and compare the questions",
      estimatedMinutes: 9,
      conceptIds: ["ai-engineering"],
      language: "python",
      agentPanel: "repeat",
      teacherKey: { teaches: "The same prompt can give a different question each time. A loop shows it." },
      instructions: "Tap your guess below. Loop 3 times, sending the same prompt. Print 1:, 2:, 3: before each reply.",
      starterCode: `from classlab import ai\n\nprompt = ${q(LOOP)}\n# send it 3 times, and print 1:, 2:, 3: before each reply\n`,
      intendedSolution: `from classlab import ai\n\nprompt = ${q(LOOP)}\nfor i in range(1, 4):\n    answer = await ai.ask(prompt)\n    print(f"{i}:", answer)\n`,
      validator: "require_construct:for && require_call:ask && stdout_regex:1\\s*[:.][\\s\\S]*2\\s*[:.][\\s\\S]*3\\s*[:.]",
      failHint: "for i in range(1, 4): gives you 1, 2 and 3. Print each number before its reply.",
      cta: { action: "open-editor", label: "Open qm1-ask-again.py" },
      theory: {
        title: "Ask it again",
        body: "Same prompt, three times. Guess first.",
        beats: [
          {
            type: "concept",
            explainer: {
              term: "Same prompt, three times",
              text: "Will the three questions match?",
              diagram: "qm-three-unknowns",
            },
          },
          {
            type: "concept",
            explainer: {
              term: "Your turn",
              text: "Guess first, then loop.",
              points: [
                "Tap the guess you wrote on paper. Run waits for it.",
                "Loop 3 times. Send the same prompt each time.",
                "Pick one question as card 1. Then quiz your teacher with it.",
              ],
            },
            teacherNote: "When a child reads you card 1, try to answer it. Answers: 1. Glucose (sugar) and oxygen. 2 and 3. Photosynthesis (the same question in different words).",
          },
        ],
      },
    },
    {
      id: "qm1-quick-check",
      title: "Quick check",
      stepType: "checkpoint",
      whatYoullLearn: "Check what you know about prompts and replies",
      estimatedMinutes: 3,
      conceptIds: ["ai-engineering"],
      teacherKey: { teaches: "Same prompt, different replies is normal; a prompt is the words your code sends." },
      instructions: "Answer all three.",
      theory: {
        title: "Quick check",
        body: "Three questions.",
        beats: [
          {
            type: "question",
            caption: "You send the same quiz-question prompt three times. What can happen?",
            reveal: "There's some chance in how each reply is written, so replies can differ.",
            options: [
              opt("It must give the same reply", false, "Not always. There's some chance in how each reply is written.", "expects the AI to work like a calculator"),
              opt("The replies can be different", true, "Right. There's some chance in how each reply is written, so replies can differ."),
              opt("It shows an error the second time", false, "Sending it again is fine. Nothing breaks.", "thinks repeating a prompt breaks it"),
            ],
          },
          {
            type: "question",
            caption: "What is a prompt?",
            reveal: "Your prompt is the words your code sends to the AI.",
            options: [
              opt("The reply the AI sends back", false, "That's the reply. The prompt is what you sent.", "mixes up prompt and reply"),
              opt("The Python file that you run", false, "The file holds your prompt. The prompt is the words.", "mixes up prompt and program"),
              opt("The words your code sends", true, "Right. Your prompt is what you ask."),
            ],
          },
          {
            type: "question",
            caption: "Jada and her teacher sent the same prompt to the same AI and got different questions. What does that tell you?",
            reveal: "Same prompt, different replies is normal.",
            options: [
              opt("Both worked; replies can vary", true, "Right. Same prompt, different replies is normal."),
              opt("One of them typed it wrong", false, "Same prompt in, and still different out. Nothing was typed wrong.", "blames a typo"),
              opt("The teacher's AI is a better one", false, "It's the same AI. Its replies just vary.", "thinks there are better and worse copies"),
            ],
          },
        ],
      },
    },
    {
      id: "qm1-is-it-right",
      title: "Is it right?",
      stepType: "guided",
      whatYoullLearn: "Check an AI reply against your chapter, and show the sentence",
      estimatedMinutes: 7,
      conceptIds: ["ai-engineering", "hallucination-mitigation"],
      language: "python",
      agentPanel: "check",
      teacherKey: { teaches: "A reply that prints with no error can still be wrong. Check it against the book." },
      instructions: "Send the prompt and print the reply. Then: is it right? Tap the sentence that shows it.",
      starterCode: `from classlab import ai\n\nprompt = ${q(CHECK)}\n# send it, then print the reply after "Quiz Master:"\n`,
      intendedSolution: `from classlab import ai\n\nprompt = ${q(CHECK)}\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`,
      validator: "require_call:ask && stdout_regex:Quiz Master:? (?!<coroutine)\\S",
      failHint: "Send it with answer = await ai.ask(prompt), then print(\"Quiz Master:\", answer).",
      cta: { action: "open-editor", label: "Open qm1-is-it-right.py" },
      theory: {
        title: "Is it right?",
        body: "Test what Quiz Master knows before it writes Friday's quiz.",
        beats: [
          {
            type: "story",
            image: "/demo/qm/m7-l1-s.webp",
            imageFit: "contain",
            imageBg: "#2b2a22",
            imageDescription: "Ms. Carter in her science classroom, chin on hand, looking at a laptop showing a question mark beside an open textbook.",
            caption: "Before Quiz Master writes Friday's quiz, test what it knows.",
            say: "When you Run, your chapter opens on the board. It is the one Ms. Carter teaches from.",
          },
          {
            type: "concept",
            explainer: {
              term: "Will it warn you?",
              text: "Your code prints whatever the AI says back.",
              diagram: "qm-reply-unknown",
            },
          },
          {
            type: "concept",
            explainer: {
              term: "Your turn",
              text: "Send the prompt. Then check the reply on the board.",
              points: [
                "Right, Wrong, or The book doesn't say?",
                "Tap the sentence in your chapter that shows it.",
              ],
            },
            teacherNote: "Answer: Wrong. Sentences 7 to 9: two raw materials (carbon dioxide and water); sunlight gives the energy. Let them find the sentence.",
          },
        ],
      },
    },
    {
      id: "qm1-never-left",
      title: "The prompt never left",
      stepType: "debug",
      whatYoullLearn: "Find and fix a missing await in a practice program",
      estimatedMinutes: 5,
      conceptIds: ["ai-engineering"],
      language: "python",
      agentPanel: "debug",
      teacherKey: { teaches: "Without await, ai.ask never runs: nothing is sent and Python warns \"never awaited\"." },
      instructions: "Practice program, not your code. Run it as it is. Answer the question below. Then fix it and run.",
      starterCode: `# Practice program. This isn't your code.\nfrom classlab import ai\n\nprompt = ${q(ROOTS)}\nanswer = ai.ask(prompt)\nprint("Quiz Master:", answer)\n`,
      intendedSolution: `# Practice program. This isn't your code.\nfrom classlab import ai\n\nprompt = ${q(ROOTS)}\nanswer = await ai.ask(prompt)\nprint("Quiz Master:", answer)\n`,
      validator: "require_call:ask && stdout_regex:Quiz Master:? (?!<coroutine)\\S",
      failHint: "\"Quiz Master:\" still has no real reply after it. Read the warning, then fix the line that sends the prompt.",
      cta: { action: "open-editor", label: "Open qm1-never-left.py" },
      theory: {
        title: "The prompt never left",
        body: "A practice program prints something odd. Find out why, then fix it.",
        beats: [
          {
            type: "concept",
            explainer: {
              term: "Something's off",
              text: "This practice program isn't yours. Run it and see what happens.",
              diagram: "qm-debug-program",
            },
          },
          {
            type: "concept",
            explainer: {
              term: "Your turn",
              text: "Run it first, as it is.",
              points: [
                "Read what it prints, and Python's warning.",
                "Answer the question on the board.",
                "Then fix it and Run again.",
              ],
            },
            teacherNote: "Adding await before the first Run is refused on purpose. Seeing it fail is the step.",
          },
        ],
      },
    },
    {
      id: "qm1-final-check",
      title: "Final check",
      stepType: "checkpoint",
      whatYoullLearn: "Check what you know about prompts, replies and checking",
      estimatedMinutes: 4,
      conceptIds: ["ai-engineering", "hallucination-mitigation"],
      teacherKey: { teaches: "No error is not the same as true; check the AI against a source you trust." },
      instructions: "Answer all five.",
      theory: {
        title: "Final check",
        body: "Five questions.",
        beats: [
          {
            type: "question",
            caption: "Your program printed an AI reply with no error. What does that tell you?",
            reveal: "No error only means the code ran. The fact is still unchecked.",
            options: [
              opt("The fact in the reply is correct", false, "A wrong fact prints with no error too.", "equates running with truth"),
              opt("The code ran; the fact is unchecked", true, "Right. No error only means the code ran."),
              opt("The AI checked the fact before replying", false, "It doesn't check its own facts, and it won't warn you.", "assumes the AI checks itself"),
            ],
          },
          {
            type: "question",
            caption: "Quiz Master wrote: plants give out carbon dioxide while making food. Your textbook says oxygen. What do you do?",
            reveal: "For Ms. Carter's quiz, the book is the source.",
            options: [
              opt("Keep the book's fact and log it", true, "Right. For Ms. Carter's quiz, the book is the source."),
              opt("Trust the AI; it has read more", false, "It has read a lot, and it was still wrong here.", "trusts the AI over the source"),
              opt("Ask it \"are you sure?\" and believe it", false, "That's just another reply. It can be wrong too.", "treats a second reply as a check"),
            ],
          },
          {
            type: "question",
            caption: "A prompt gave Ms. Carter a great question. She runs the same prompt on Friday. What should she expect?",
            reveal: "The same prompt can give a different reply.",
            options: [
              opt("The same great question, word for word", false, "Replies vary, even for the same prompt.", "expects the same reply every time"),
              opt("An error, since it already ran once", false, "Running it again is fine. It just answers differently.", "thinks a prompt can only run once"),
              opt("Probably a different question", true, "Right. The same prompt can give a different reply."),
            ],
          },
          {
            type: "question",
            caption: "Your code printed something odd and no reply. Python warned \"never awaited\". What's missing?",
            reveal: "In Python, nothing is sent until you await it.",
            options: [
              opt("A print of the reply", false, "It printed. There was no reply to print.", "blames the print"),
              opt("await before ai.ask", true, "Right. In Python, nothing is sent until you await it."),
              opt("A longer prompt", false, "The prompt was fine. It was never sent.", "blames the prompt"),
            ],
          },
          {
            type: "question",
            caption: "A sports app asks an AI for a player's score and shows it right away. What should it add?",
            reveal: "Check the AI against a source you trust.",
            options: [
              opt("Nothing; it showed no error", false, "No error doesn't mean the score is right.", "equates no error with correct"),
              opt("Ask twice and keep the longer reply", false, "Longer isn't truer. Both could be wrong.", "confuses length with accuracy"),
              opt("A check against the official score", true, "Right. Check the AI against a source you trust."),
            ],
          },
        ],
      },
    },
    {
      id: "qm1-what-we-learned",
      title: "What we learned",
      stepType: "celebrate",
      whatYoullLearn: "What you did today, from your own work",
      estimatedMinutes: 3,
      conceptIds: ["ai-engineering"],
      instructions: "Look back at what you did, then finish.",
      theory: {
        title: "What we learned",
        body: "Your code can talk to an AI. Trust comes from checking.",
        beats: [
          {
            type: "story",
            image: "/demo/qm/m7-l1-r.webp",
            imageFit: "contain",
            imageBg: "#1c2433",
            imageDescription: "The student at a laptop in the evening, one question card on the screen, looking pleased.",
            // The live end-step pattern (Teach the Machine): ① painted moment,
            // ② "🎉 what you made" from saved work, ③ "➡️ next time".
            caption: "Your Quiz Master has begun!",
            say: "It can talk. Trust comes from checking.",
          },
          {
            type: "celebrate",
            say: "Here is what you made today, from your own work.",
            explainer: {
              term: "🎉 What you made today",
              text: "Built only from your own work today.",
              diagram: "qm-made-l1",
            },
          },
          {
            type: "cliffhanger",
            say: "Next time, Ms. Carter reads your card 1. Is one question enough for Friday's quiz?",
            explainer: {
              term: "➡️ Next time",
              text: "Ms. Carter reads your card 1. What does Friday's quiz need?",
              diagram: "qm-next-l1",
            },
          },
        ],
      },
    },
  ],
};

writeFileSync(new URL("../client/src/data/projects/agent-l1-full-command.json", import.meta.url),JSON.stringify(lesson, null, 2) + "\n");
console.log("wrote", lesson.tasks.length, "steps");
