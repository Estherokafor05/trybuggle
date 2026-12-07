// Server-only entry points import this bank. Never pass correct answers to a lesson component.
import type { Question } from "@/lib/assessment-scoring";
function q(
  id: string,
  prompt: string,
  options: string[],
  answer: number,
  explanation: string,
): Question {
  return {
    id,
    prompt,
    options: options.map((text, i) => ({ id: String(i), text })),
    correct: String(answer),
    explanation,
  };
}
export const assessmentBank: Record<string, Question[]> = {
  "what-counts-as-ai": [
    q(
      "meaning",
      "Which explanation would help someone new to AI?",
      [
        "AI is a broad field of systems that can recognise patterns, make predictions or create content.",
        "AI means a computer has human feelings.",
        "AI is any electrical device.",
      ],
      0,
      "AI covers a range of capabilities and approaches. It does not mean that a system feels like a person.",
    ),
    q(
      "timer",
      "A timer rings five minutes after you set it. What can you conclude?",
      [
        "It must have learned your habits.",
        "A fixed countdown can work without AI.",
        "Anything automatic is AI.",
      ],
      1,
      "The timer can follow a fixed instruction using ordinary software. Automatic operation alone does not prove AI is involved.",
    ),
    q(
      "learning",
      "A system uses labelled cat and dog pictures to learn patterns. What is this an example of?",
      [
        "A simple timer.",
        "Machine learning.",
        "A guarantee that every future picture will be labelled correctly.",
      ],
      1,
      "Learning patterns from examples is machine learning. It is one way to build AI and does not guarantee correct results.",
    ),
    q(
      "generative",
      "A tool creates a first draft from Maya’s meeting request. Which description fits?",
      [
        "Generative AI creates content from a request.",
        "Every word must be a verified fact.",
        "The tool has automatically sent the invitation.",
      ],
      0,
      "Creating content is a generative task. A draft still needs review, and generating it does not mean it has been sent.",
    ),
    q(
      "wrongtime",
      "The draft says 9:00, but Maya never supplied a time. What is the best next step?",
      [
        "Trust it because the writing sounds confident.",
        "Check the actual meeting record and correct the draft.",
        "Ask the same tool if it is sure and treat that as proof.",
      ],
      1,
      "Compare the claim with a reliable source such as the actual calendar. Confidence is not evidence.",
    ),
  ],
  "ai-in-your-day": [
    q(
      "alarm",
      "Maya’s basic alarm rings at the time she set. Does this alone show that it uses AI?",
      [
        "Yes, because it is on a phone.",
        "No. It can follow a fixed instruction without AI.",
        "Yes, because it helps her work.",
      ],
      1,
      "An automatic feature is not automatically an AI feature.",
    ),
    q(
      "photos",
      "Why might a photo app find dog pictures that Maya never named?",
      [
        "Some apps recognise patterns in image content.",
        "Every picture must secretly have a dog filename.",
        "The app knows exactly what Maya wants.",
      ],
      0,
      "Some photo apps use AI to recognise image content. A likely match still needs checking.",
    ),
    q(
      "route",
      "A map predicts a 20-minute journey. What does that mean?",
      [
        "Arrival in exactly 20 minutes is guaranteed.",
        "It is an estimate based on available information.",
        "No route check is needed.",
      ],
      1,
      "Travel-time predictions can change with traffic and other conditions. Maya checks the route and allows for uncertainty.",
    ),
    q(
      "fit",
      "The camera is 28 cm long. The suggested bag supports cameras up to 25 cm. What should Maya conclude?",
      [
        "The bag is suitable because it costs less than $40.",
        "The stated size requirement is not met, even if the price is suitable.",
        "The recommendation overrides the product specification.",
      ],
      1,
      "A suitable price does not fix a size mismatch. Check each requirement against the product’s actual specifications.",
    ),
    q(
      "verify",
      "Maya is unsure whether a booking email is genuine. What is a sensible check?",
      [
        "Trust it because it reached the inbox.",
        "Use only the contact number inside the unexpected message.",
        "Compare her booking record and contact the centre through details she already trusts.",
      ],
      2,
      "A message can be misclassified. Check expected details and use a known contact if unsure.",
    ),
  ],
  "before-chatgpt": [
    q(
      "origins",
      "When did researchers start working on the idea of artificial intelligence?",
      [
        "In 2022, when ChatGPT was released.",
        "In the 1950s.",
        "In 1997, when a computer beat a chess champion.",
      ],
      1,
      "Turing's 1950 paper and the 1956 Dartmouth workshop mark the early days of AI research, decades before chat tools.",
    ),
    q(
      "expert",
      "How did an expert system usually work?",
      [
        "It learned patterns from millions of photos.",
        "It followed if-then rules written down from human experts.",
        "It chatted with people in plain language.",
      ],
      1,
      "Expert systems turned experts' knowledge into rules that the computer followed.",
    ),
    q(
      "machine-learning",
      "What makes machine learning different from writing every rule by hand?",
      [
        "The computer finds patterns in many examples.",
        "The computer can never make mistakes.",
        "A person writes a rule for every possible situation.",
      ],
      0,
      "Machine learning finds patterns in examples. It can still make mistakes, so results need checking.",
    ),
    q(
      "before-2022",
      "Which of these was already using AI in many places before 2022?",
      [
        "A basic kitchen timer.",
        "Email spam filters.",
        "An ordinary light switch.",
      ],
      1,
      "Many email services used AI to sort spam long before chat tools appeared. A timer or switch follows fixed instructions.",
    ),
    q(
      "what-changed",
      "What changed in November 2022?",
      [
        "AI was invented.",
        "Almost anyone could type a question in plain words and get a written reply.",
        "Computers recognised speech for the first time.",
      ],
      1,
      "ChatGPT and similar tools made AI visible and easy to use. AI itself was decades old.",
    ),
  ],
  "ai-or-software": [
    q(
      "automatic",
      "A calendar shows a reminder 15 minutes before every meeting. What does this tell you?",
      [
        "It must be using AI.",
        "It can work by following a fixed instruction.",
        "It has learned the person's habits.",
      ],
      1,
      "A reminder can come from a fixed instruction written in advance. Working automatically does not prove AI is involved.",
    ),
    q(
      "trained",
      "How was the smart inbox tool built?",
      [
        "Someone wrote a rule for every possible message.",
        "It was trained on messages that people had already sorted.",
        "It reads every message exactly the way a person does.",
      ],
      1,
      "The tool learned patterns from examples that people had sorted, then uses them to suggest folders.",
    ),
    q(
      "prediction",
      "The inbox tool suggests a folder for a new message. What is that suggestion?",
      [
        "A guaranteed answer.",
        "A prediction that can be wrong.",
        "A rule that Daniel wrote.",
      ],
      1,
      "Learned patterns give a best guess. Predictions can be wrong, so important ones need checking.",
    ),
    q(
      "human-check",
      "An AI tool's prediction could cause a problem if it is wrong. What should happen?",
      [
        "Accept it, because computers don't make mistakes.",
        "A person checks it before it is used.",
        "Ask the tool whether it is sure.",
      ],
      1,
      "Predictions can be wrong. A person checks results that matter, rather than relying on the tool to check itself.",
    ),
    q(
      "label",
      "A product is advertised as “smart”. How can you tell whether it uses AI?",
      [
        "Look for reliable information about how it works, and say you are unsure if there is none.",
        "The word “smart” proves it uses AI.",
        "If it looks modern, it uses AI.",
      ],
      0,
      "A label or appearance is not evidence. Reliable information about how it works matters, and “not sure” is an honest answer.",
    ),
  ],
  "what-ai-can-do": [
    q(
      "confident",
      "The AI summary says a driving licence is required, but the job description does not. What does this show?",
      [
        "AI can state made-up details confidently.",
        "The job description must be wrong.",
        "AI only writes true facts.",
      ],
      0,
      "Generative AI can produce confident but false details, so claims need checking.",
    ),
    q(
      "check-source",
      "How should Amina check the claims in an AI summary?",
      [
        "Trust them if they sound professional.",
        "Ask the AI whether it is sure.",
        "Compare them with the original source.",
      ],
      2,
      "Checking against the source is an independent check. Asking the same tool is not.",
    ),
    q(
      "privacy",
      "A colleague wants to paste applicants' CVs into a public AI website. What should Amina check first?",
      [
        "Whether the website looks professional.",
        "Whether the tool is approved, secure and allowed under privacy rules.",
        "Whether the CVs are long.",
      ],
      1,
      "Personal information should only go into tools that are approved, secure and allowed for that purpose.",
    ),
    q(
      "bias",
      "Why might an AI screening tool rank candidates unfairly?",
      [
        "It can repeat unfair patterns from the information it learned from.",
        "It always chooses at random.",
        "It knows each candidate personally.",
      ],
      0,
      "If past information reflects unfair decisions, a tool that learned from it can repeat them.",
    ),
    q(
      "decision",
      "Who should decide which candidate gets the job?",
      [
        "The AI tool, because it is faster.",
        "The interview panel, using the same criteria for everyone.",
        "Whoever the AI ranks first.",
      ],
      1,
      "Decisions that affect people's jobs stay with responsible people using fair, agreed criteria.",
    ),
  ],
  "a-new-helper": [
    q(
      "what-is-a-chat-tool",
      "What is an AI chat tool?",
      [
        "A website or app where you type a request in ordinary words and it types an answer back.",
        "A search engine that only shows links to other websites.",
        "A tool that books rooms and calls people for you.",
      ],
      0,
      "Chat tools such as ChatGPT, Gemini, Claude and Copilot answer requests in ordinary words. They help with words, not with doing tasks like booking rooms.",
    ),
    q(
      "how-it-writes",
      "How does a chat tool write its answers?",
      [
        "It looks up each fact in a trusted database first.",
        "It predicts which words are most likely to come next, based on patterns in text it learned from.",
        "It copies the answer from one website.",
      ],
      1,
      "Chat tools predict likely next words. That is why their writing flows smoothly, but it is not checking facts as it goes.",
    ),
    q(
      "confident",
      "A chat tool's answer sounds polished and confident. What does that tell you?",
      [
        "It is definitely correct.",
        "It has been checked by an expert.",
        "Not much about whether it is correct: it can sound just as sure when it is wrong.",
      ],
      2,
      "Fluent, confident writing is what chat tools are built to produce. It is not a sign that the details are true.",
    ),
    q(
      "fifty-years",
      "The draft says the centre has served the community \u201cfor over fifty years\u201d. Maya never mentioned this. What should she do?",
      [
        "Check when the centre actually opened before printing it.",
        "Keep it, because it sounds good.",
        "Ask the chat tool if it is sure.",
      ],
      0,
      "Specific details the tool was not given, such as dates and numbers, need checking with a reliable source. Asking the same tool is not an independent check.",
    ),
    q(
      "first-draft",
      "What is the best way to use what a chat tool writes?",
      [
        "Paste it straight into the newsletter.",
        "Treat it as a first draft, and check the details someone else might rely on.",
        "Ignore it and start again from scratch.",
      ],
      1,
      "Let AI give you a quick first draft, then check the details before you use them.",
    ),
  ],
  "the-email-that-said-nothing": [
    q(
      "why-vague",
      "Maya asked \u201cWrite an email about the open day\u201d and got a vague email with a date she never gave. Why?",
      [
        "The chat tool was broken.",
        "It had almost nothing to go on, so it wrote something general and guessed the details.",
        "Chat tools always add a date to emails.",
      ],
      1,
      "The tool only knows what you tell it. With almost no detail, it fills the gaps with general wording and guesses.",
    ),
    q(
      "better-request",
      "Which request is most likely to get a useful email?",
      [
        "Write an email about our open day.",
        "Write a really good email.",
        "Write a short, friendly email inviting local club leaders to run a stall at our open day on Saturday the 21st in the main hall.",
      ],
      2,
      "It says who the email is for, what it should do, when and where, and how it should sound.",
    ),
    q(
      "four-questions",
      "Which questions help most before you send a request?",
      [
        "Who is it for, what should it say or do, when and where, and how should it sound?",
        "How long can my request be?",
        "Which chat tool is the most popular?",
      ],
      0,
      "Answering these four questions gives the tool what it needs, so it has less to guess.",
    ),
    q(
      "contacts",
      "Maya is about to paste the group leaders' names and phone numbers into the chat. What should she do?",
      [
        "Paste them, so the email feels personal.",
        "Leave them out: \u201clocal club and group leaders\u201d is all the tool needs.",
        "Paste only the phone numbers.",
      ],
      1,
      "Give the tool what it needs to write the email, not other people's personal details.",
    ),
    q(
      "check-details",
      "The improved email includes a date, a time and a place. What should Maya do before sending it?",
      [
        "Send it straight away, because her request was clear.",
        "Ask the chat tool to double-check itself.",
        "Check the date, time and place against the calendar.",
      ],
      2,
      "Even with a clear request, check the details someone will rely on against a reliable source.",
    ),
  ],
  "three-tries-at-the-flyer": [
    q(
      "close-draft",
      "Maya's first flyer draft has all the right details, but it is too long and formal. What is the best next step?",
      [
        "Give up and write it herself.",
        "Start a new chat and type the same request again.",
        "Stay in the same chat and tell the tool what to keep and what to change.",
      ],
      2,
      "When a draft is close, keep the conversation going. The tool can build on what it already wrote.",
    ),
    q(
      "useful-follow-up",
      "Which follow-up message is most useful?",
      [
        "Make it better.",
        "Keep the date, time and place. Make it no more than fifty words.",
        "Try again.",
      ],
      1,
      "It says exactly what to keep and what to change, so the tool has less to guess.",
    ),
    q(
      "change-tone",
      "The shorter flyer still sounds stiff. What could Maya type to change how it sounds?",
      [
        "Make it sound like I\u2019m inviting a neighbour.",
        "Make it longer.",
        "Add more about the community centre.",
      ],
      0,
      "Describing the tone you want, like inviting a neighbour, changes how it sounds without losing the details.",
    ),
    q(
      "translation",
      "Maya cannot read the translated flyer the chat tool gave her. What should she do before putting it up?",
      [
        "Put it up, because chat tools are always right about languages.",
        "Ask the chat tool whether its translation is correct.",
        "Ask someone who speaks the language to read it.",
      ],
      2,
      "If you cannot check something yourself, ask someone who can. The volunteer changed two words that sounded odd.",
    ),
    q(
      "main-lesson",
      "What is the main lesson from Maya's three tries?",
      [
        "The first draft is always the best one.",
        "If a draft is close, tell the tool what to keep and what to change.",
        "Chat tools only work if you ask three times.",
      ],
      1,
      "There is nothing special about three tries. Keep going until the draft is right, saying what to keep and what to change.",
    ),
  ],
  "thirty-pages-by-friday": [
    q(
      "show-where",
      "Maya asked the chat tool to show where each checklist item comes from in the guide. Why does that help?",
      [
        "It makes the checklist longer.",
        "It makes it easier to check each item against the original.",
        "It means the checklist must be correct.",
      ],
      1,
      "Page references let you go straight to that part of the original and check it. They do not prove the list is right or complete.",
    ),
    q(
      "before-sending",
      "The twelve-point checklist looks complete. What should Maya do before sending it to Rosa?",
      [
        "Check the most important sections of the guide against the checklist.",
        "Send it, because it looks complete.",
        "Ask the chat tool if anything is missing and trust its answer.",
      ],
      0,
      "Go back to the parts of the original that matter most. Here, that was the safety sections.",
    ),
    q(
      "what-was-wrong",
      "Every item on the AI checklist was correct. What was the problem?",
      [
        "The page numbers were wrong.",
        "It used too much jargon.",
        "It left out the first-aid requirement.",
      ],
      2,
      "Every line can look right, and the list can still leave out something important.",
    ),
    q(
      "honest-note",
      "What did Maya tell Rosa when she handed over the checklist?",
      [
        "Nothing about how she made it.",
        "That she used AI to draft it and checked the safety requirements against the guide.",
        "That the AI had checked it for her.",
      ],
      1,
      "Being open about how you used AI, and what you checked, helps the person relying on your work.",
    ),
    q(
      "using-summaries",
      "You are using an AI summary to make a decision. What should you do?",
      [
        "Go back to the parts of the original that matter most, and look for what is missing.",
        "Trust the summary if it sounds confident.",
        "Read only the first point of the summary.",
      ],
      0,
      "A summary is a starting point. Check the parts you will act on against the original.",
    ),
  ],
  "the-grant-that-didnt-exist": [
    q(
      "why-check",
      "The chat tool gave Maya a grant name, an amount and a link. Why did she need to check them?",
      [
        "AI answers can include names, figures and links that look real but are not.",
        "Chat tools only make mistakes with numbers.",
        "She did not need to. They sounded convincing.",
      ],
      0,
      "Sounding convincing is not the same as being real. The grant had no funder and no official page.",
    ),
    q(
      "page-not-found",
      "The grant link says \u201cPage not found\u201d. What is the best next step?",
      [
        "Assume the page has moved and keep the grant in the report.",
        "Ask the chat tool for a different link.",
        "Look for the funder\u2019s official page, or ask someone who would know, like the local volunteer office.",
      ],
      2,
      "Check with an official source or someone who would know. The volunteer office had never heard of the grant.",
    ),
    q(
      "steer",
      "Which question is least likely to steer the chat tool towards the answer you want?",
      [
        "We qualify for this grant, right?",
        "What are the eligibility rules, and where can I check them?",
        "This grant is perfect for us, isn\u2019t it?",
      ],
      1,
      "Asking for the rules and where to check them gives you something to verify, instead of inviting agreement.",
    ),
    q(
      "out-of-date",
      "A chat tool tells you about a grant that was real a few years ago. What is the risk?",
      [
        "The details may be out of date, so check the current rules and deadlines.",
        "There is no risk. Facts do not change.",
        "The chat tool will always warn you if something is out of date.",
      ],
      0,
      "AI answers can include information that was true once but is out of date. Check the official page for current details.",
    ),
    q(
      "money-health-law",
      "When should you check an AI answer with a reliable source or a qualified person?",
      [
        "Only if the answer sounds wrong.",
        "Never. AI is usually right.",
        "Before acting on anything that could affect your money, health or legal rights.",
      ],
      2,
      "Use AI to get familiar with the topic and work out what to ask, then check before you act.",
    ),
  ],
  "the-volunteer-list": [
    q(
      "where-it-goes",
      "Grace pastes the members list into a free chat tool and presses Send. Where does it go?",
      [
        "Nowhere. It disappears when she closes the app.",
        "To the company that runs the tool, where it may be kept, reviewed by staff or used to improve the AI.",
        "Only to Grace\u2019s own phone.",
      ],
      1,
      "What you send leaves your device. Depending on the tool and its settings, it may be kept and used.",
    ),
    q(
      "fine-to-paste",
      "Which of these is fine to paste into a chat tool?",
      [
        "A member\u2019s phone number and address.",
        "Your online banking password.",
        "The centre\u2019s opening times and a draft newsletter.",
      ],
      2,
      "General information with nothing private in it is fine. Personal details and passwords are not.",
    ),
    q(
      "safest-way",
      "You want help tidying a list of members. What\u2019s the safest way?",
      [
        "Describe the problem using made-up details like \u201cMember 1\u201d, or use a tool your organisation has approved.",
        "Paste the list, then delete the chat afterwards.",
        "Paste only half of the list.",
      ],
      0,
      "Take the private details out first. Deleting the chat afterwards may not remove what was already sent.",
    ),
    q(
      "settings",
      "Your chat tool lets you turn off chat history. What does that mean for you?",
      [
        "It\u2019s now safe to share anything.",
        "It may mean less is kept, but you should still keep private details out.",
        "Nothing. It\u2019s not worth doing.",
      ],
      1,
      "It\u2019s worth using, but keeping a chat out of your history doesn\u2019t necessarily mean nothing is stored.",
    ),
    q(
      "workplace",
      "At work, who decides which AI tools you can use with customer or member details?",
      [
        "Whoever is using the tool at the time.",
        "The company that makes the chat tool.",
        "Your workplace, so check its rules or ask your manager.",
      ],
      2,
      "For private information from work, check which tools your workplace allows.",
    ),
  ],
  "mum-its-me": [
    q(
      "sounds-like",
      "A voice note from an unfamiliar number sounds exactly like your daughter. What does that tell you?",
      [
        "It must be her, because voices can\u2019t be copied.",
        "Not enough on its own. AI can copy a voice using recordings of someone speaking.",
        "It\u2019s her, as long as she calls you \u201cMum\u201d.",
      ],
      1,
      "AI can copy the sound of someone\u2019s voice, even from a short clip posted online. Sounding right isn\u2019t proof.",
    ),
    q(
      "check",
      "The voice note asks for money to get home. What\u2019s the safest way to check?",
      [
        "Reply to the voice note and ask if it\u2019s really her.",
        "Call back the number the voice note came from.",
        "Call her on the number you already have saved.",
      ],
      2,
      "Use a number you already know. Replying or calling the new number only reaches whoever sent the message.",
    ),
    q(
      "signs",
      "Which of these is a reason to stop and check?",
      [
        "A message that says: send money now, keep it quiet, don\u2019t call back.",
        "A message from a saved number asking what time dinner is.",
        "A friend asking how your day was.",
      ],
      0,
      "Messages like this try to make you act before you\u2019ve had time to think. Hurry, secrecy and money are reasons to check.",
    ),
    q(
      "code-word",
      "Your family agrees on a code word for urgent requests. What makes a good one?",
      [
        "Your pet\u2019s name, because it\u2019s easy to remember.",
        "Something private you haven\u2019t shared online, used as well as calling back.",
        "Any word, so you no longer need to call back.",
      ],
      1,
      "A code word is another check, not a replacement. Choose something not online, and still call back on a number you know.",
    ),
    q(
      "already-sent",
      "You realise you\u2019ve already sent money to a scammer. What should you do?",
      [
        "Contact your bank or payment service straight away, using its official contact details.",
        "Wait a few days to see if the money comes back.",
        "Reply to the scammer and ask for it back.",
      ],
      0,
      "Act straight away. Use the official contact details for your bank or payment service and tell them what happened.",
    ),
  ],
  "the-video-in-the-group-chat": [
    q(
      "familiar-face",
      "A video shows a well-known presenter recommending an investment app. What does her familiar face and voice tell you?",
      [
        "It must be genuine, because you recognise her.",
        "It’s probably genuine if lots of people have shared it.",
        "Not enough on its own. AI can make someone appear to say words they never said.",
      ],
      2,
      "This is often called a deepfake. A familiar face and voice can be faked, so check where the video came from.",
    ),
    q(
      "check-source",
      "What’s the best way to check whether the presenter really made the video?",
      [
        "Find her official page yourself and see what she has said.",
        "Tap the link in the video to look at the app.",
        "Ask in the group chat whether anyone thinks it’s real.",
      ],
      0,
      "Go to a source you find yourself, such as her official page, and look for reliable reporting.",
    ),
    q(
      "nothing-odd",
      "You watch a video closely and the mouth and voice look completely natural. What does that mean?",
      [
        "It’s definitely real.",
        "It isn’t enough to tell. Some fakes look and sound convincing.",
        "It’s definitely fake.",
      ],
      1,
      "Odd mouths or flat voices can be clues, but some fakes are convincing. You need more than a careful look.",
    ),
    q(
      "reverse-search",
      "What can a reverse image search help you find?",
      [
        "The password of the account that posted it.",
        "Whether the people in the chat have watched it.",
        "Where a picture appeared before, perhaps with a different story.",
      ],
      2,
      "Searching with a screenshot can show where a picture came from. It won’t always find an answer.",
    ),
    q(
      "cant-confirm",
      "You’ve checked a surprising post but still can’t confirm it. What can you do?",
      [
        "Leave it unshared.",
        "Forward it, but add “not sure if true”.",
        "Forward it only to close family.",
      ],
      0,
      "If you can’t confirm something, you don’t have to pass it on.",
    ),
  ],
  "the-perfect-job-offer": [
    q(
      "professional",
      "A job offer letter has your name, a smart logo and perfect spelling. What does that tell you?",
      [
        "Very little. AI can help scammers make convincing-looking documents.",
        "The company must be genuine.",
        "It’s safe to pay any fee they ask for.",
      ],
      0,
      "Good spelling and a smart logo give you very little to go on. Look at what the offer asks you to do.",
    ),
    q(
      "fee",
      "A recruiter asks you to pay a “refundable” training fee with a gift card before you start. What should you do?",
      [
        "Pay it, since you’ll get it back.",
        "Ask the recruiter to send the gift card details again.",
        "Don’t pay. Stop and check who’s behind the offer.",
      ],
      2,
      "Genuine employers don’t ask you to pay by gift card to get a job. Gift card codes are very hard to get back.",
    ),
    q(
      "check-company",
      "What’s the safest way to check whether a company is real?",
      [
        "Click the website link in the message.",
        "Search for the company yourself, and search its name with the words “job scam”.",
        "Ask the recruiting assistant if it’s genuine.",
      ],
      1,
      "Find the company away from the message’s links, and look for contact details you can check independently.",
    ),
    q(
      "red-flags",
      "Which set of requests is a warning sign?",
      [
        "Questions about your experience and when you could start.",
        "An invitation to an interview at the company’s office.",
        "Pay by gift card, reply within twenty-four hours and keep the offer confidential.",
      ],
      2,
      "Money by gift card, a deadline and a request to keep quiet are reasons to stop and check.",
    ),
    q(
      "already-paid",
      "Sam realises it’s a scam. He hasn’t paid. What should he do?",
      [
        "Save the messages, report the advert to the job site and block the account.",
        "Reply to tell the scammer he knows.",
        "Delete everything and say nothing.",
      ],
      0,
      "Saving and reporting can stop others being caught. If you’ve already paid, contact the payment provider straight away.",
    ),
  ],
  "the-summer-flyer": [
    q(
      "same-family",
      "You ask an AI image tool for “families at a community centre”. Every picture shows the same kind of young family. Why might that happen?",
      [
        "AI learns patterns from examples and can keep repeating some of them.",
        "The tool is showing the most typical family, so it’s accurate.",
        "Someone at the company chose that family on purpose.",
      ],
      0,
      "AI learns patterns from examples. It can keep repeating some patterns and leave other people out.",
    ),
    q(
      "writing",
      "Where can bias from AI show up?",
      [
        "Only in pictures.",
        "Only in writing.",
        "In pictures and in writing, such as stories that always make the nurse a woman.",
      ],
      2,
      "You can notice it in pictures and in writing. Those patterns can slip into what you make unless you look for them.",
    ),
    q(
      "better-request",
      "The pictures leave out older people and wheelchair users who use your centre. What’s a good next step?",
      [
        "Use them anyway, because they look cheerful.",
        "Ask again, describing different ages, backgrounds and people with disabilities, then check each picture.",
        "Stop using pictures of people altogether.",
      ],
      1,
      "Describe the people you mean, then still look carefully at each result before you use it.",
    ),
    q(
      "mayor",
      "A volunteer wants an AI picture of the mayor joining in at the centre. She hasn’t agreed to come. What’s the problem?",
      [
        "There isn’t one, as long as the picture looks good.",
        "AI pictures of real people are always too blurry.",
        "People would think she’d been there, and you need permission to use someone’s likeness.",
      ],
      2,
      "Look at what someone might believe when they see it, and get permission before using someone’s likeness.",
    ),
    q(
      "honest",
      "Your flyer includes one picture made with AI. What should you do?",
      [
        "Make clear it was made with AI, following the rules for your workplace or course.",
        "Say nothing, because nobody will notice.",
        "Say every picture was made with AI, to be safe.",
      ],
      0,
      "Be honest about AI help, and follow the rules for your workplace or course.",
    ),
  ],
};

// Module final assessments: short refreshers across the module's lessons.
export const moduleAssessmentBank: Record<string, Question[]> = {
  "ai-foundations": [
    q(
      "explain-ai",
      "A new colleague asks you what AI is. Which answer is most accurate?",
      [
        "A computer that thinks and feels like a person.",
        "A broad name for computer systems that can recognise patterns, make predictions or create content.",
        "Any machine that runs on electricity.",
      ],
      1,
      "AI covers many kinds of systems that recognise, predict or create. It does not mean a machine thinks or feels like a person. (Lesson 1)",
    ),
    q(
      "photo-search",
      "Your photo app finds pictures of the beach that you never labelled. What is it most likely doing?",
      [
        "Recognising patterns in the pictures.",
        "Searching file names you typed.",
        "Choosing pictures at random.",
      ],
      0,
      "Some photo apps use AI to recognise what is in a picture, then suggest likely matches. It is still worth checking the results. (Lesson 2)",
    ),
    q(
      "journey-estimate",
      "A map app says your journey will take 25 minutes. What is that estimate?",
      [
        "A promise that cannot change.",
        "A prediction that can change as traffic changes.",
        "A fixed rule written for your route.",
      ],
      1,
      "Journey times are predictions based on current and past information. They are best guesses, not promises. (Lesson 2)",
    ),
    q(
      "history",
      "Which statement about the history of AI is true?",
      [
        "People have worked on AI since the 1950s, and chat tools made it much easier to use.",
        "AI began in 2022, when chat tools were released.",
        "AI was invented in 1997 when a computer won at chess.",
      ],
      0,
      "The term artificial intelligence dates from 1956. ChatGPT and similar tools in 2022 made AI far more visible, but it was not new. (Lesson 3)",
    ),
    q(
      "coffee-machine",
      "The office coffee machine starts brewing at 8 am every weekday. Does it need AI?",
      [
        "Yes, anything automatic uses AI.",
        "Yes, because it is useful.",
        "No, it can follow a set schedule.",
      ],
      2,
      "Following a fixed schedule is ordinary software. Automatic and useful does not mean AI. (Lesson 4)",
    ),
    q(
      "misfiled",
      "An inbox tool files a complaint under Compliments because it contains the word “thanks”. What does this show?",
      [
        "AI predictions can be wrong, so a person should check the important ones.",
        "The tool fully understands what people mean.",
        "Someone wrote a rule telling it to file complaints there.",
      ],
      0,
      "Tools that learn patterns match things like words. They can miss what a message actually means, so people check. (Lesson 4)",
    ),
    q(
      "request",
      "You ask an AI tool to draft a reply to a customer. What should you leave out of your request?",
      [
        "The tone you want.",
        "The customer's bank details.",
        "What the reply should be about.",
      ],
      1,
      "Give the tool what the task needs and nothing personal it does not. Bank details are private information. (Lesson 5)",
    ),
    q(
      "policy-summary",
      "An AI tool drafts a summary of a company policy that will go to all staff. What should happen next?",
      [
        "Send it, because it sounds professional.",
        "Ask the AI whether it is accurate.",
        "Check it against the actual policy before sharing it.",
      ],
      2,
      "People will rely on the summary, so check it against the source. Asking the same tool is not an independent check. (Lesson 5)",
    ),
  ],
  "talking-to-ai": [
    q(
      "delivery-date",
      "A chat tool writes a friendly reply to a customer that includes a delivery date. What should you do before sending it?",
      [
        "Send it, because it sounds confident.",
        "Check the date and any other details someone will rely on.",
        "Ask the chat tool if it is sure.",
      ],
      1,
      "Sounding confident is not the same as being right. Check the details someone will rely on. (Episode 2.1)",
    ),
    q(
      "least-to-guess",
      "Which request gives a chat tool the least to guess?",
      [
        "Write a message about the meeting.",
        "Write a really professional message.",
        "Write a short, polite message to the parents\u2019 group moving Thursday\u2019s meeting to 6 pm in the school library.",
      ],
      2,
      "It says who it is for, what it should say, when and where, and how it should sound. (Episode 2.2)",
    ),
    q(
      "leave-out",
      "You want help writing a reminder to your team. What should you leave out of the chat?",
      [
        "Your colleagues\u2019 phone numbers and home addresses.",
        "What the reminder is about.",
        "The tone you want.",
      ],
      0,
      "Give the tool what it needs to write, not other people\u2019s personal details. (Episode 2.2)",
    ),
    q(
      "close-draft",
      "A draft is close but too long. What is the most useful next message?",
      [
        "Start again.",
        "Keep the date and place. Make it no more than three sentences.",
        "Make it better.",
      ],
      1,
      "Keep the conversation going, and say what to keep and what to change. (Episode 2.3)",
    ),
    q(
      "rental-summary",
      "A chat tool summarises a 20-page rental agreement. Before signing, what should you do?",
      [
        "Trust it, because summaries cover everything.",
        "Ask for an even shorter summary.",
        "Read the parts about money, notice and your responsibilities in the original, and look for anything missing.",
      ],
      2,
      "Go back to the parts of the original that matter most, and look for what is missing as well as what is there. (Episode 2.4)",
    ),
    q(
      "benefit-claim",
      "A chat tool tells you about a benefit you can claim, with an amount and a link. What should you do before applying?",
      [
        "Check the official website or ask a qualified adviser for the current rules.",
        "Apply straight away, because the link looks real.",
        "Ask the chat tool \u201cI qualify, right?\u201d",
      ],
      0,
      "For anything about your money, health or legal rights, check with a reliable source or a qualified person before you act. (Episode 2.5)",
    ),
  ],
  "staying-safe-with-ai": [
    q(
      "paste-letter",
      "You want a chat tool to help you write a letter to your landlord about a repair. What should you do first?",
      [
        "Paste the whole letter, including your name, address and tenancy number.",
        "Take out the personal details, or use labels like \u201cmy landlord\u201d and \u201cmy flat\u201d.",
        "Paste it, then delete the chat once you have the answer.",
      ],
      1,
      "What you send goes to the company that runs the tool. Take private details out before you paste. (Episode 3.1)",
    ),
    q(
      "voice-note",
      "A voice note that sounds like your brother asks you to send money urgently and not to call him. What should you do?",
      [
        "Send it quickly, because you recognise his voice.",
        "Reply to the voice note to ask if it\u2019s really him.",
        "Call him on the number you already have saved before doing anything.",
      ],
      2,
      "AI can copy a voice. Check using a number you already know, however familiar the voice sounds. (Episode 3.2)",
    ),
    q(
      "celebrity-video",
      "A video of a famous chef recommending an investment app is being shared in your family chat. What\u2019s the best way to check it?",
      [
        "Find the chef\u2019s official page yourself and look for reliable reporting.",
        "Watch the video again closely. If nothing looks odd, it\u2019s real.",
        "Forward it to a few people and see what they think.",
      ],
      0,
      "Some fakes look and sound convincing. Check the source yourself, and if you can\u2019t confirm it, leave it unshared. (Episode 3.3)",
    ),
    q(
      "job-fee",
      "A job offer looks professional, with your name, a logo and perfect spelling. Then it asks you to pay a fee by gift card within a day. What does this tell you?",
      [
        "The polish shows the company is genuine, so the fee is probably fine.",
        "Gift cards are a safe way to pay because they can\u2019t be stolen.",
        "The request is a red flag. Check the company yourself before paying or sharing anything.",
      ],
      2,
      "AI can help scammers look professional. Judge an offer by what it asks: money by gift card, a deadline and secrecy are reasons to stop. (Episode 3.4)",
    ),
    q(
      "ai-pictures",
      "You use AI to make pictures for a club poster, and every picture shows the same kind of person. What should you do?",
      [
        "Use them, since the tool picked the most typical people.",
        "Ask again, describing the range of people you mean, and check each picture before you use it.",
        "Add a note saying the pictures were made with AI, and leave them as they are.",
      ],
      1,
      "AI can repeat patterns from its examples and leave people out. Ask for what you need, then look at who is included. (Episode 3.5)",
    ),
    q(
      "stop-check",
      "Which habit protects you against all of the scams in this module?",
      [
        "Only trusting messages that have good spelling.",
        "Acting quickly before an offer runs out.",
        "Stopping to check another way when a message asks for money, hurry or secrecy.",
      ],
      2,
      "Voice notes, videos and job offers can all be faked. What they ask you to do is the clue: stop, check another way, then act. (Module 3)",
    ),
  ],
};
