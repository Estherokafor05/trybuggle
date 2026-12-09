// Read & Explore guides. Each step has an interactive activity (see
// components/explore) plus a written explanation used by the text-only
// reading page, so every learning outcome is available without JavaScript.
export type GuideStep = {
  id: string;
  title: string;
  /** One plain sentence telling the learner what they will do. */
  goal: string;
  reading: string[];
  takeaway: string;
};
export type ExploreGuide = {
  slug: string;
  title: string;
  steps: GuideStep[];
  reflections: string[];
};
export const exploreGuides: Record<string, ExploreGuide> = {
  "what-counts-as-ai": {
    slug: "what-counts-as-ai",
    title: "Help Maya understand AI",
    reflections: [
      "In my own words, AI is…",
      "One way AI could help me is…",
      "Before using an AI result, I would check…",
    ],
    steps: [
      {
        id: "meet",
        title: "What does AI mean?",
        goal: "Tap each tool to see what it does, then answer one question.",
        reading: [
          "Maya works at a community centre. People at work keep talking about AI, and she wants to understand what it actually means.",
          "AI is short for artificial intelligence. It is a name for computer systems that can do tasks such as recognising patterns, making predictions or creating text and pictures. AI covers many different kinds of tools, not one single machine.",
          "For example, a speech tool can take a recording and turn it into written words. A photo tool can look at a picture and suggest what is in it. A writing tool can take a short request and produce a first draft. These tools do not think or feel like a person, and their results still need checking.",
        ],
        takeaway:
          "AI is a broad name for computer systems that can recognise, predict or create.",
      },
      {
        id: "automatic",
        title: "Automatic or AI?",
        goal: "Start Maya's kitchen timer and decide whether it uses AI.",
        reading: [
          "Maya sets a kitchen timer for five minutes. When the time is up, it rings. The timer follows a fixed instruction that a person gave it. It does not need AI to do that.",
          "Next, Maya speaks a reminder into her phone: “Bring a notebook.” Her words appear as text. Some speech tools use AI to recognise patterns in the sound of a voice and work out the words.",
          "Both things happen automatically, but they work in different ways. Working automatically does not mean something uses AI. When you want to know whether a feature uses AI, look for reliable information about how it works.",
        ],
        takeaway: "Automatic does not always mean AI. Ask how it works.",
      },
      {
        id: "learn",
        title: "How can a computer learn?",
        goal: "Train a pretend system with examples, then test it on new pictures.",
        reading: [
          "Maya's phone can find photos of dogs, even though she never labelled them. One way to build a tool like this is to show a computer many example pictures, each labelled cat or dog. The computer finds patterns in the examples. This is called machine learning, and it is one common way to build AI.",
          "To see whether it learned well, we test it on pictures it has never seen. It might recognise a new dog correctly. But a partly hidden cat could fool it into guessing dog. AI can make mistakes, especially with unusual or unclear examples.",
          "This guide uses a small pretend example to show the idea. Real systems learn from far more examples, and the examples they learn from matter a great deal.",
        ],
        takeaway:
          "AI can learn patterns from examples, and it can still get things wrong.",
      },
      {
        id: "request",
        title: "Help Maya ask for a draft",
        goal: "Choose what Maya should tell an AI writing tool, then see what it writes.",
        reading: [
          "Maya needs to invite volunteers to a meeting on Thursday at 6 pm in Room Three. She uses an AI writing tool that her workplace allows. Tools that create new text or pictures are called generative AI.",
          "A good request includes what the message is for, the correct details and the tone she wants. It should not include private information, such as volunteers' phone numbers, because the tool does not need it.",
          "The tool writes: “Please join our volunteer meeting on Friday at 6 pm in Room Three. Parking is free.” It sounds confident and friendly. But a good request does not guarantee a correct result.",
        ],
        takeaway:
          "Give the tool useful details, keep private information out and expect to check the result.",
      },
      {
        id: "investigate",
        title: "Spot and fix the mistakes",
        goal: "Compare the draft with Maya's notes, find the problems and fix them.",
        reading: [
          "Maya's notes say Thursday, 6 pm, Room Three. They say nothing about parking. The draft says Friday, 6 pm, Room Three, and claims parking is free.",
          "Friday is wrong, so Maya changes it to Thursday. Free parking is not in her notes. It might be true, but she has no evidence, so she removes it. The time and room match, so they can stay.",
          "AI can produce information that sounds convincing but is not true. Asking the same tool whether it is sure is not a real check. Maya checks the facts against a reliable source and decides whether to send the message.",
        ],
        takeaway:
          "Check important details against a reliable source before you use an AI result.",
      },
      {
        id: "reflect",
        title: "Put it in your own words",
        goal: "Look back at what you learned, answer one last question and explain AI your way.",
        reading: [
          "You have learned that AI is a broad name for computer systems that can recognise patterns, make predictions or create content. Not everything automatic uses AI. Some AI learns from examples, and it can still make mistakes.",
          "When an AI answer could seriously affect someone, such as a question about health or medicine, involve a qualified person like a doctor or pharmacist. The more serious the consequences, the more careful the check.",
          "Try explaining AI to a friend using one example from your own life. Any notes you write here are private and stay on this device.",
        ],
        takeaway:
          "You can explain AI simply and know when its results need checking.",
      },
    ],
  },
  "ai-in-your-day": {
    slug: "ai-in-your-day",
    title: "Explore AI in Maya's day",
    reflections: [
      "A tool I use is…",
      "The information it uses is…",
      "What it gives me is…",
      "Before trusting it, I would check…",
    ],
    steps: [
      {
        id: "day-map",
        title: "Maya's day",
        goal: "Pick a place on the map to explore. Visit all four in any order.",
        reading: [
          "Maya is an administrator at a community centre. This evening she is running a photography club, and several everyday tools help her get ready.",
          "In each place, look for the technology that might use AI. Notice what information it uses, what it gives back and what Maya should check before relying on it. The examples are fictional, based on features some real products offer.",
        ],
        takeaway:
          "Look for the information a tool uses, what it gives back and what needs checking.",
      },
      {
        id: "home",
        title: "At home: finding a photo",
        goal: "Tap things in Maya's home to find the one that might use AI.",
        reading: [
          "Maya's alarm rings at seven because she set that time. A basic alarm follows her instruction and does not need AI.",
          "She needs a dog photo for the club poster, so she types dog into her photo app. Some photo apps use AI to recognise what is in each picture, so dog photos appear even though she never named the files. This is called recognition.",
          "The search finds several dogs, but Maya needs the club's dog in its teal collar. She opens the result and checks it is the right photo before using it.",
        ],
        takeaway:
          "Recognition finds likely matches. Maya checks the match is the right one.",
      },
      {
        id: "journey",
        title: "On the way: choosing a route",
        goal: "Find the tool that estimates journey times and see how its answer changes.",
        reading: [
          "Maya opens a map app. It estimates thirty minutes on her usual road and twenty minutes on another route. Some map apps use AI to combine current traffic with patterns from past journeys to estimate travel time. This is called prediction.",
          "Then traffic builds up and the other route changes to thirty-five minutes. A prediction is a best guess based on the information available. It is not a promise, and it can change.",
          "Maya checks the route suits her journey and leaves a little extra time, rather than trusting the first number she sees.",
        ],
        takeaway: "Predictions are best guesses and can change.",
      },
      {
        id: "centre",
        title: "At the centre: a missing email",
        goal: "Find where Maya's booking email went and decide how she should check it.",
        reading: [
          "At the centre, Maya cannot find the booking confirmation for tonight's room. She finds it in her Spam folder. Some email services use AI to sort messages into groups such as Inbox and Spam. This is called classification.",
          "Sorting can be wrong. A genuine message can land in Spam, and a misleading message can reach the Inbox. The folder alone does not prove whether a message is safe.",
          "Maya compares the details with her own booking record. If she is still unsure, she contacts the venue using details she already knows, not a link or number in the email.",
        ],
        takeaway: "A folder label is a sorting guess, not proof that a message is safe.",
      },
      {
        id: "shopping",
        title: "Shopping: a suggested bag",
        goal: "See why the shop suggests a bag, then check whether it fits.",
        reading: [
          "Maya looks online for a bag to carry the club camera. After she views a few, the shop suggests another one. Some shops use AI to find patterns in what people view and buy, and suggest products. This is called recommendation.",
          "The camera is 28 cm long, and the suggested bag fits cameras up to 25 cm. It is within budget, but it will not fit.",
          "A suggestion can be relevant without meeting your needs. Maya checks the size and price herself, then decides to keep looking.",
        ],
        takeaway: "A recommendation is a suggestion. You make the decision.",
      },
      {
        id: "day-reflect",
        title: "What did you notice?",
        goal: "Review the four ways AI helped Maya, then find an example in your own day.",
        reading: [
          "Across her day, Maya used tools that may use AI to recognise photos, predict journey times, classify emails and recommend products. In every case, Maya checked the result and made the decision herself.",
          "Think of a tool in your own day, such as a music app suggesting songs or a streaming service suggesting films. What information does it use? What does it give you? What would you check?",
          "It is fine to be unsure whether a tool uses AI. Look for reliable information from the company before deciding. Any notes you write here are private and stay on this device.",
        ],
        takeaway:
          "Recognise, predict, classify and recommend: AI helps, and you stay in charge.",
      },
    ],
  },
  "before-chatgpt": {
    slug: "before-chatgpt",
    title: "The AI Time Machine",
    reflections: [
      "In my own words, AI didn't start with ChatGPT because…",
      "One older AI tool I've used without noticing is…",
      "What surprised me most was…",
    ],
    steps: [
      {
        id: "time-1950",
        title: "1950: Could machines think?",
        goal: "Play a short version of Turing's conversation game, then answer one question.",
        reading: [
          "Sarah is a pharmacist. At a team meeting, her manager mentions that AI has been around for decades. Sarah is surprised, so she takes a trip back in time to find out where it began.",
          "Her first stop is 1950. Computers fill whole rooms and are mostly used for calculations. The mathematician Alan Turing writes a paper asking whether machines could think. Because “think” is hard to define, he suggests a practical test instead: a person chats by text with two hidden partners, one a person and one a machine. If the person cannot reliably tell which is which, that says something about what the machine can do.",
          "Turing's question was not about building any particular product. It was about whether machines could show behaviour we usually link with human intelligence, such as using language.",
        ],
        takeaway:
          "In 1950, Turing asked whether machines could show intelligent behaviour, decades before chat tools.",
      },
      {
        id: "time-1956",
        title: "1956: The field gets a name",
        goal: "Choose the name researchers gave their new field.",
        reading: [
          "In the summer of 1956, a group of researchers met at Dartmouth College in the United States. Their workshop was called the Dartmouth Summer Research Project on Artificial Intelligence.",
          "The name stuck. It is why we say “artificial intelligence”, or AI, today. That makes the term about seventy years old, much older than most of the tools people now link with it.",
        ],
        takeaway: "The term artificial intelligence comes from a 1956 workshop.",
      },
      {
        id: "time-rules",
        title: "1970s to 1980s: Teaching computers rules",
        goal: "Use a rule-based printer helper until it reaches a problem it cannot solve.",
        reading: [
          "For many years, a popular way to build AI was to write rules. Researchers asked experts, such as doctors or engineers, how they made decisions, then turned the answers into long lists of “if this, then that” instructions. These programs were often called expert systems.",
          "Imagine a printer helper. It asks whether the printer is switched on and whether there is paper in the tray, and gives the matching advice. For common problems, that works well.",
          "But rule-based systems were fragile. Every rule had to be written by hand, and when a problem came up that nobody had planned for, the system had no answer. When results fell short of big promises, interest and funding dropped for a while. These quiet periods are often called “AI winters”. Research carried on through them.",
        ],
        takeaway:
          "Rule-based systems worked for narrow jobs but got stuck when no rule fitted.",
      },
      {
        id: "time-1997",
        title: "1997 onwards: Searching and learning",
        goal: "Sort four examples: rules and searching, or learning from examples?",
        reading: [
          "In 1997, IBM's Deep Blue beat the world chess champion Garry Kasparov. Deep Blue did not learn chess the way a person does. It searched through enormous numbers of possible moves using rules and scoring that people had written.",
          "Over the following years, another approach grew: machine learning. Instead of writing every rule by hand, people gave computers many examples and let them find patterns. That made computers much better at recognising images, recognising speech and making predictions.",
          "Both approaches are part of AI's history, and many tools today combine them.",
        ],
        takeaway:
          "Deep Blue searched using rules written by people. Machine learning finds patterns in examples.",
      },
      {
        id: "time-2022",
        title: "2022: Put the story in order",
        goal: "Tap the milestones in the order they happened, then answer one question.",
        reading: [
          "By the 2010s, AI was already part of everyday life. Spam filters, photo search and route suggestions used it, often without people noticing.",
          "In November 2022, OpenAI released ChatGPT, and similar tools from other companies soon followed. For the first time, almost anyone could type a question in plain words and get a written reply on almost any topic.",
          "AI was not new in 2022. What changed was how visible and easy to use it became.",
        ],
        takeaway:
          "In 2022, chat tools made AI easy for anyone to talk to. AI itself was decades old.",
      },
      {
        id: "time-reflect",
        title: "Back to today",
        goal: "Help Sarah answer a colleague, then put the story in your own words.",
        reading: [
          "Sarah is back at work. She now knows that AI grew from decades of research: questions in the 1950s, rule-based systems, quiet periods when progress stalled, and the rise of machine learning. ChatGPT is one recent chapter in a much longer story.",
          "Think about a tool you have used for years, such as a spam filter or photo search. It may have been using AI long before chat tools appeared. Any notes you write here are private and stay on this device.",
        ],
        takeaway:
          "AI has been around for decades. It just became much easier to see.",
      },
    ],
  },
  "ai-or-software": {
    slug: "ai-or-software",
    title: "Step into Daniel's reception",
    reflections: [
      "A tool I use that follows set instructions is…",
      "A tool I use that might learn from examples is…",
      "Before I call something AI, I would ask…",
    ],
    steps: [
      {
        id: "rec-desk",
        title: "Daniel's desk",
        goal: "Tap each tool to see what it does, then guess which ones use AI.",
        reading: [
          "Daniel is a receptionist at a busy company. His colleagues say the new tools mean AI is helping with almost everything. Daniel is not so sure.",
          "His desk has four tools: a calendar that sends reminders, a check-in tablet for visitors, a shared inbox that suggests where messages should go, and a badge printer. All of them do things automatically. The question is how each one works.",
        ],
        takeaway: "Automatic tools are everywhere. How they work is what matters.",
      },
      {
        id: "rec-reminder",
        title: "Set a reminder",
        goal: "Book an appointment, choose a reminder and fast-forward the clock.",
        reading: [
          "Daniel books a visitor for two o'clock and asks for a reminder fifteen minutes before. At quarter to two, the reminder appears.",
          "The calendar is following an instruction someone wrote: when an appointment is fifteen minutes away, show a reminder. Change the time and the reminder moves with it. Same input, same result, every time. It does not learn, guess or predict, so it does not need AI.",
        ],
        takeaway: "Following a fixed instruction is ordinary software, not AI.",
      },
      {
        id: "rec-checkin",
        title: "Welcome a visitor",
        goal: "Sign a visitor in on the tablet, then see what happens with a small typo.",
        reading: [
          "A visitor types her name and who she is meeting on the reception tablet. The system saves her details, prints a badge and messages her host.",
          "Each step is an instruction set up in advance. If the visitor types the host's name with a small mistake, the system cannot work out who she meant. It simply reports that the host was not found. It follows steps; it does not understand.",
        ],
        takeaway: "A system can collect, store and act on information without AI.",
      },
      {
        id: "rec-inbox",
        title: "Teach the inbox",
        goal: "Sort example messages, then see how the tool predicts where new ones go.",
        reading: [
          "The shared inbox tool works differently. Nobody wrote a rule for every possible message. Instead, it was trained on messages that people had already sorted into folders such as Parking and Deliveries.",
          "It learns patterns, such as words that often appear in parking questions, and uses them to predict where a new message belongs. This is machine learning, one way of building AI. Its suggestions are predictions, so they can be wrong.",
        ],
        takeaway: "Some AI learns patterns from examples and uses them to predict.",
      },
      {
        id: "rec-mistake",
        title: "Spot the mistake",
        goal: "Check four suggestions from the inbox tool and fix any that are wrong.",
        reading: [
          "One message says: “The visitor check-in tablet isn't working.” The tool filed it under Visitor Information, probably because of the words “visitor” and “check-in”.",
          "Daniel reads the whole message. Someone is reporting a broken device, so it belongs with IT Support. The tool matched words; Daniel understood the need. Predictions like this still need a person to check them.",
        ],
        takeaway: "AI predictions can be wrong, so a person checks the important ones.",
      },
      {
        id: "rec-sort",
        title: "AI or ordinary software?",
        goal: "Sort five tools, then compare with your first guesses.",
        reading: [
          "The reminder and the check-in tablet follow instructions people wrote. A spreadsheet total follows a formula. None of these needs AI. The inbox tool learned from examples, which is one way AI can work.",
          "Some AI also uses rules, like the expert systems in Lesson 3, which captured experts' knowledge to make judgments. And sometimes you simply cannot tell: a product called “smart” may or may not use AI. Without reliable information about how it works, “not enough information” is an honest answer.",
          "Any notes you write here are private and stay on this device.",
        ],
        takeaway:
          "Don't go by the label. Ask what a system does and how it works.",
      },
    ],
  },
  "what-ai-can-do": {
    slug: "what-ai-can-do",
    title: "Help Amina hire fairly",
    reflections: [
      "One task AI could help me with is…",
      "Something I would always check is…",
      "A decision I would keep for a person is…",
    ],
    steps: [
      {
        id: "hr-brief",
        title: "Brief the assistant",
        goal: "Choose what Amina should give the AI assistant, then see its draft.",
        reading: [
          "Amina works in HR. Her team is hiring an office administrator, and she is using the AI assistant her company has approved to prepare interview materials.",
          "A useful request includes the public job description, the role title and the tone she wants. It should not include applicants' names or CVs: the assistant does not need them, and they are personal information. The assistant then writes a first draft of interview questions and a short job summary.",
        ],
        takeaway: "Give AI what the task needs and nothing personal it doesn't.",
      },
      {
        id: "hr-facts",
        title: "Fact-check the summary",
        goal: "Compare each claim in the AI summary with the job description.",
        reading: [
          "The summary says the role involves managing the diary, answering enquiries and keeping records, which all match the job description. It also says a full driving licence is required. The job description never mentions one.",
          "The assistant made that detail up and stated it confidently. If Amina published it, people without a licence might not apply. She removes it and checks every claim against the source.",
        ],
        takeaway: "AI can sound confident and still be wrong. Check claims against the source.",
      },
      {
        id: "hr-questions",
        title: "Review the questions",
        goal: "Keep or remove each suggested interview question.",
        reading: [
          "Most suggested questions are about the job, such as managing a busy diary or keeping records accurate. Two are not: “Do you have children, or are you planning to?” and “What year did you leave school?”, which can hint at a candidate's age.",
          "Questions like these have nothing to do with doing the job and could treat candidates unfairly. Amina removes them and checks the list against her company's approved interview guidance.",
        ],
        takeaway: "AI suggestions can be unfair. A person reviews them before they are used.",
      },
      {
        id: "hr-privacy",
        title: "The CV idea",
        goal: "Decide what to do with a colleague's suggestion about applicants' CVs.",
        reading: [
          "A colleague suggests pasting every applicant's CV into a public AI website to pick the best ones. The CVs contain names, addresses and work histories that people shared for one purpose: applying for this job.",
          "Before sharing personal information with any tool, Amina asks: is the tool approved, is it secure, and do our privacy rules allow it? Being able to process information does not make a tool the right place for it.",
        ],
        takeaway: "Protecting people's information is part of using AI responsibly.",
      },
      {
        id: "hr-ranking",
        title: "Who decides?",
        goal: "A tool ranks the candidates. Decide what Amina's team should do.",
        reading: [
          "A screening tool scores each CV and says Candidate B is the best match. It made that ranking by comparing CVs with people the company hired before.",
          "If past hiring was unfair, a tool like this can repeat the same pattern. That is why the interview panel assesses every candidate against the same agreed criteria, and the panel, not the tool, is responsible for the decision.",
        ],
        takeaway: "When a decision affects someone's job, people stay in charge.",
      },
      {
        id: "hr-checking",
        title: "How much checking?",
        goal: "Match each situation to the level of checking it needs.",
        reading: [
          "Not every AI result needs the same care. A draft reminder about a meeting needs a quick read. A summary of a company policy needs checking against the policy. Health questions and decisions about people's jobs need a qualified or responsible person to decide.",
          "The more serious the consequences of a mistake, the more careful the check. Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Let AI help with the work, and keep people responsible for the decisions.",
      },
    ],
  },
  "a-new-helper": {
    slug: "a-new-helper",
    title: "Maya's new helper",
    reflections: [
      "One thing I could ask an AI chat tool to help with this week is…",
      "One detail I would check before using its answer is…",
    ],
    steps: [
      {
        id: "chat-busy",
        title: "Three weeks to an open day",
        goal: "Look at Maya's list and pick the jobs a chat tool could help with.",
        reading: [
          "Maya runs the office at a busy community centre. Her manager, Rosa, asks her to organise an open day in three weeks, on top of her normal work. By lunch her list is long: book the rooms, call the volunteers, get something into the newsletter, and answer a pile of emails.",
          "Her colleague Leo suggests an AI chat tool. There are several, such as ChatGPT, Gemini, Claude and Copilot, and most have a free version. You type a request in ordinary words, and it types an answer back. Chat tools are good with words: drafting, rewording and listing ideas. They cannot book a room or call a volunteer for you.",
        ],
        takeaway: "Chat tools help with words: drafts, rewording and ideas.",
      },
      {
        id: "chat-ask",
        title: "Ask the chat tool",
        goal: "Choose Maya's request and watch the chat tool answer.",
        reading: [
          "Maya types: \u201cWrite a short, welcoming paragraph about our community centre for the open day newsletter.\u201d A few seconds later, a warm, polished paragraph appears. It sounds professional, and Maya can already picture it in the newsletter.",
          "In this course, the chats are shown as examples inside the lesson. Nothing you type here is sent to any AI tool.",
        ],
        takeaway: "A chat tool can give you a polished first draft in seconds.",
      },
      {
        id: "chat-check",
        title: "Which line needs checking?",
        goal: "Read the draft and pick the line Maya should check before printing.",
        reading: [
          "Most of the paragraph is general and friendly: a welcoming place, something for everyone, come and say hello. But one line makes a specific claim: \u201cFor over fifty years, our centre has brought people together.\u201d",
          "Maya never told the tool when the centre opened. The line fits the kind of newsletter she asked for, but that does not make it true. She keeps the parts she likes and adds a note: check the opening date with Rosa before printing.",
        ],
        takeaway: "Check specific details, such as dates, numbers and names, before you use them.",
      },
      {
        id: "chat-why",
        title: "Why it sounds so sure",
        goal: "Build a sentence the way a chat tool does, one likely word at a time.",
        reading: [
          "A chat tool writes by predicting which words are most likely to come next, based on patterns it learned from an enormous amount of text. That is why its writing flows so smoothly: it has seen millions of well-written paragraphs.",
          "But it is not checking facts as it goes. It is choosing words that sound right. So it can sound exactly as confident when it is wrong as when it is right.",
        ],
        takeaway: "Sounding confident is not the same as being right.",
      },
      {
        id: "chat-turn",
        title: "Your turn",
        goal: "Think of something to ask a chat tool, and one detail you would check.",
        reading: [
          "The habit this module builds is simple: let AI help you get a first draft, then check the details someone else might rely on before you use it.",
          "Think of one thing you could ask an AI chat tool to help with this week, such as a message, a short description or a list of ideas, and one detail you would check in its answer. Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Draft with AI, then check the details before you use them.",
      },
    ],
  },
  "the-email-that-said-nothing": {
    slug: "the-email-that-said-nothing",
    title: "Maya's invitation",
    reflections: [
      "A message I might ask AI to write this week is…",
      "To give it less to guess, I would tell it…",
    ],
    steps: [
      {
        id: "email-first",
        title: "Maya's first try",
        goal: "Read the email the chat tool wrote and find what is wrong with it.",
        reading: [
          "Maya wants to invite local clubs and groups to the open day. The gardening club could bring seedlings, and the chess club might run a quick game for anyone who wants to learn. She opens the chat tool and types: \u201cWrite an email about the open day.\u201d",
          "The reply talks about \u201can exciting event\u201d with \u201cfun for all the family\u201d, and says the open day is on the twelfth, a date Maya never gave. If she sent it as it was, the chess club would have no idea she wanted them to run a stall.",
        ],
        takeaway: "With almost nothing to go on, a chat tool writes something general and guesses the details.",
      },
      {
        id: "email-missing",
        title: "What was missing?",
        goal: "Decide what Maya could add to her request to make the biggest difference.",
        reading: [
          "The problem was not the tool. It was the request. Maya knows what the open day is for and who she wants there, but all she gave the tool was \u201cwrite an email about the open day\u201d.",
          "The tool only knows what you tell it. The more useful detail you give, the less it has to guess.",
        ],
        takeaway: "The tool only knows what you tell it.",
      },
      {
        id: "email-build",
        title: "Build a better request",
        goal: "Choose who it is for, what it should do, when and where, and the tone, then send it.",
        reading: [
          "Maya tries again: \u201cWrite a short, friendly email to the people who run local clubs and community groups. Invite them to run a stall at our open day in the main hall so they can meet people who might want to join.\u201d Then she adds the confirmed date and time.",
          "This time the invitation asks the groups to run a stall, and says where to go and when to be there. Maya checks both against the calendar, then tweaks the opening so it sounds like her.",
        ],
        takeaway: "Who, what, when and where, and tone: four details that make a request clear.",
      },
      {
        id: "email-private",
        title: "Keep contact details out",
        goal: "Decide what Maya should do with the group leaders' names and phone numbers.",
        reading: [
          "Maya almost pastes in the list of group leaders' names and phone numbers too. Then she stops. \u201cLocal club and group leaders\u201d is all the tool needs to write the invitation, so she keeps their contact details out of the chat.",
          "Module 3 explains what can happen to what you type into a chat tool.",
        ],
        takeaway: "Give the tool what it needs to write, not other people's personal details.",
      },
      {
        id: "email-turn",
        title: "Your turn",
        goal: "Pick the clearest request, then plan one of your own.",
        reading: [
          "Before you send a request, ask yourself four things. Who is it for? What do I want it to say or do? When and where, if those details matter? And how should it sound?",
          "Think of a message you might ask AI to write this week, and what you would tell it so it has less to guess. Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Ask four questions before you send a request.",
      },
    ],
  },
  "three-tries-at-the-flyer": {
    slug: "three-tries-at-the-flyer",
    title: "Maya's flyer",
    reflections: [
      "A draft I would like to improve is…",
      "To change its length, I would type…",
      "To change how it sounds, I would type…",
    ],
    steps: [
      {
        id: "flyer-first",
        title: "The first draft",
        goal: "Decide which parts of Maya's first draft to keep and which to change.",
        reading: [
          "With the invitations ready, Maya turns to the flyer. She imagines someone walking past the noticeboard on their way out. They have a few seconds to see what is happening and decide if they want to come.",
          "She tells the chat tool who the flyer is for, what is happening, when and where, and asks for a friendly tone. The draft comes back with all the right details, but it starts with \u201cWe are delighted to announce that the community centre will be hosting its forthcoming open day.\u201d Nobody is reading all that on their way out.",
        ],
        takeaway: "A close draft can keep its details and change its wording.",
      },
      {
        id: "flyer-next",
        title: "What would you say next?",
        goal: "Choose Maya's next message to the chat tool.",
        reading: [
          "Maya is about to write it herself. Instead, she stays in the same chat and types: \u201cKeep the date, time and place. Make it no more than fifty words.\u201d",
          "In the same chat, the tool can build on the draft it already wrote. Telling it what to keep and what to change gives it far less to guess than starting again or saying \u201cmake it better\u201d.",
        ],
        takeaway: "Tell the tool what to keep and what to change.",
      },
      {
        id: "flyer-tone",
        title: "Change how it sounds",
        goal: "Choose a follow-up that changes the tone, then send it.",
        reading: [
          "The new version fits on the flyer, but there is still a line about \u201copportunities for community engagement\u201d. Maya tries one more time: \u201cMake it sound like I\u2019m inviting a neighbour.\u201d",
          "This time it starts with \u201cCome and see what\u2019s happening at your community centre.\u201d That sounds like something she would put on the noticeboard.",
        ],
        takeaway: "You can ask for a different length, a different tone, or both.",
      },
      {
        id: "flyer-check",
        title: "Ask someone who can check",
        goal: "Decide what Maya should do with a translation she cannot read.",
        reading: [
          "Maya thinks of the families who would find the flyer easier to read in another language, and asks for a translated version. Since she cannot check the translation herself, she asks a volunteer who speaks the language to read it.",
          "He changes two words that sounded odd. Then both versions go up.",
        ],
        takeaway: "If the tool gives you something you cannot check yourself, ask someone who can.",
      },
      {
        id: "flyer-turn",
        title: "Your turn",
        goal: "Pick the most useful follow-up, then plan one of your own.",
        reading: [
          "If a draft is close, you can keep the conversation going. Tell the tool what to keep and what to change. And if it gives you something you cannot check yourself, ask someone who can.",
          "Think of a draft you would like to improve. What would you type to change its length? What would you type to change how it sounds? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Keep the conversation going: say what to keep and what to change.",
      },
    ],
  },
  "thirty-pages-by-friday": {
    slug: "thirty-pages-by-friday",
    title: "Maya's safety checklist",
    reflections: [
      "A long document I deal with is…",
      "Before acting on an AI summary of it, I would read this part myself…",
    ],
    steps: [
      {
        id: "pages-first",
        title: "Thirty pages",
        goal: "See what Maya asked the chat tool, and which part of her request will help her check the result.",
        reading: [
          "On Monday morning, Rosa forwards Maya a guide from the local authority about running public events safely. \u201cCould you turn this into a checklist for the open day? I\u2019ll need it by Friday.\u201d The guide is thirty pages long.",
          "Maya gives the public guide to the chat tool and asks: \u201cSummarise this in plain language, then turn it into a checklist. Show me where each item comes from in the guide.\u201d A twelve-point checklist appears, and even the jargon is explained: a risk assessment is where you work out what could go wrong and what you can do to reduce the risk.",
        ],
        takeaway: "Ask the tool to show where each point comes from, so you can check it.",
      },
      {
        id: "pages-send",
        title: "Would you send it?",
        goal: "Decide what Maya should do with a checklist that looks ready.",
        reading: [
          "The checklist feels like something Maya could forward to Rosa right now. It looks complete, and every item has a page number.",
          "But looking complete is not the same as being complete. Rosa will rely on this list to keep people safe on the day, so Maya needs to know it covers what the guide actually requires.",
        ],
        takeaway: "A summary that looks complete still needs checking before you rely on it.",
      },
      {
        id: "pages-check",
        title: "Check against the guide",
        goal: "Check the guide's safety requirements against the checklist, and find what is missing.",
        reading: [
          "Maya opens the guide alongside the checklist and starts with the safety sections. As she reads each requirement in the guide, she checks that it is on her list. Fire exits: there it is. Emergency contacts: got those.",
          "Then she reaches the first-aid section. For this event, the guide says a trained first-aider has to be on site for the whole day. There is no first-aid item on the checklist at all. Every line on the checklist can look right, and the list can still leave out something important.",
        ],
        takeaway: "Look for what is missing, as well as what is there.",
      },
      {
        id: "pages-fix",
        title: "Fixed, and honest about it",
        goal: "Decide what Maya should tell Rosa when she hands over the checklist.",
        reading: [
          "Maya adds the missing item and confirms that a trained volunteer can cover the whole day. The checklist is now hers: she has checked the parts that matter most, and she is responsible for what she sends.",
          "On Friday, she gives Rosa the checklist with a note explaining that she used AI to draft it and checked the safety requirements against the guide.",
        ],
        takeaway: "Say how you used AI, and what you checked.",
      },
      {
        id: "pages-turn",
        title: "Your turn",
        goal: "Choose which part of a long document to read for yourself, then plan one of your own.",
        reading: [
          "When you are using a summary to make a decision, go back to the parts of the original that matter most. Look for what is missing as well as what is there.",
          "Think of a long document you deal with. Which part would you go back and read for yourself before acting on an AI summary? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Before acting on a summary, read the parts that matter most yourself.",
      },
    ],
  },
  "the-grant-that-didnt-exist": {
    slug: "the-grant-that-didnt-exist",
    title: "Maya's grant",
    reflections: [
      "A question about money, health or the law I might ask a chat tool is…",
      "To check the answer, I would go to or ask…",
    ],
    steps: [
      {
        id: "grant-first",
        title: "A grant made for them",
        goal: "Find the details in the chat tool's answer that Maya would need to check.",
        reading: [
          "The flyer is up and the stalls are filling. Then Maya looks at the budget: once they have paid for printing and supplies, there is hardly anything left. She asks the chat tool, \u201cAre there any small grants for community open days?\u201d",
          "It comes back with a grant name, an amount and a link. The grant sounds like it was made for events exactly like theirs. \u201cRosa will want to see this,\u201d Maya thinks, and starts adding it to her report.",
        ],
        takeaway: "Names, figures and links can look real and still need checking.",
      },
      {
        id: "grant-check",
        title: "What would you check?",
        goal: "Decide how Maya should check the grant before it goes in her report.",
        reading: [
          "Maya clicks the link: page not found. \u201cMaybe they moved it,\u201d she thinks. She searches for the grant by name. Still nothing. So she calls the local volunteer office and reads out the name.",
          "\u201cWhere did you hear about that one?\u201d the person on the phone asks. \u201cWe don\u2019t know of a grant by that name. But I can send you two schemes that are open right now.\u201d Maya takes the grant out of her report. The name, the amount and the web address had all sounded convincing, but she could not find a funder or an official application page to back them up.",
        ],
        takeaway: "Check with the official source, or someone who would know.",
      },
      {
        id: "grant-steer",
        title: "The way you ask",
        goal: "Choose a question that gives Maya something to verify, then ask it.",
        reading: [
          "An AI answer can contain names, figures, quotes and links that look real. It can also give you information that was true once but is out of date.",
          "And the way you ask can steer the answer. \u201cWe qualify for this grant, right?\u201d invites agreement. \u201cWhat are the eligibility rules, and where can I check them?\u201d gives you something to verify.",
        ],
        takeaway: "Ask for the rules and where to check them, not for agreement.",
      },
      {
        id: "grant-funder",
        title: "The funder's own page",
        goal: "Decide what Maya should check before she applies for a real grant.",
        reading: [
          "Maya opens the funders\u2019 own pages, checks the criteria and deadlines, and applies for one of the grants.",
          "On open-day morning, the first visitors come through the door. A child sits down for a game of chess. Someone from the gardening club hands out a seedling. Across the hall, Rosa catches Maya\u2019s eye and gives her a thumbs-up.",
        ],
        takeaway: "Check the criteria and deadlines on the official page before you act.",
      },
      {
        id: "grant-turn",
        title: "Your turn",
        goal: "Decide what to do with an AI answer about your rights, then plan one of your own.",
        reading: [
          "When an answer could affect your money, your health or your legal rights, you can use AI to get familiar with the topic and work out what to ask. Check the answer with a reliable source or a qualified person before you act on it.",
          "Think of a question about money, health or the law you might ask an AI chat tool. Where would you go, or who would you ask, to check the answer? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "For money, health and the law, check before you act.",
      },
    ],
  },
  "the-volunteer-list": {
    slug: "the-volunteer-list",
    title: "Grace's list",
    reflections: [
      "One thing I will always take out before I paste is…",
      "Something I could ask AI using made-up details instead is…",
    ],
    steps: [
      {
        id: "list-where",
        title: "Where does it go?",
        goal: "Follow Grace's message after she presses Send.",
        reading: [
          "On Monday morning, a new volunteer called Grace arrives early. Rosa gives her a spreadsheet to tidy. Some members are listed twice, and phone numbers are in the wrong columns. Grace has an idea: \u201cI could ask that AI tool Maya uses.\u201d She pastes the list into a chat: names, phone numbers, home addresses, even the notes about who needs help getting to the centre.",
          "\u201cWhen you send something to an online chat tool, you\u2019re sending it to the company running it,\u201d Maya explains. \u201cDepending on the service and its settings, it may keep what you send. Some chats may be reviewed by staff or used to improve the AI.\u201d",
        ],
        takeaway: "What you send leaves your device and goes to the company that runs the tool.",
      },
      {
        id: "list-sort",
        title: "Fine, remove first, or never?",
        goal: "Sort ten things into fine to share, remove the private details first, or never share.",
        reading: [
          "Plenty of what you might ask a chat tool has nothing private in it: opening times, a draft newsletter, a question about how to do something in a spreadsheet.",
          "Some things are fine once you take the personal details out. And some things never go into a chat tool at all: passwords, card details, one-time codes and private details like someone\u2019s health.",
        ],
        takeaway: "General information is fine. Personal details come out first. Passwords, card details and codes stay out.",
      },
      {
        id: "list-takeout",
        title: "Take it out",
        goal: "Swap the private details in a request for labels, then send it.",
        reading: [
          "Grace deletes the unsent message. Together, she and Maya write a new request that describes the problem, with a few made-up rows to show it. The tool explains what to do, and Grace follows the steps in the centre\u2019s own spreadsheet. The real member details stay in the centre\u2019s own system.",
          "\u201cSo I can get help without sending the actual list?\u201d \u201cExactly.\u201d Labels like \u201cMember 1\u201d or \u201c[address]\u201d usually work just as well as the real thing.",
        ],
        takeaway: "Describe the problem with made-up details. The help is just as useful.",
      },
      {
        id: "list-settings",
        title: "Find the setting",
        goal: "Switch off chat history and training on a made-up settings screen.",
        reading: [
          "Later, Maya shows Grace the privacy settings. Some tools let you stop your chats being used for training. Some offer temporary chats.",
          "The options vary from tool to tool, and keeping a chat out of your history doesn\u2019t necessarily mean nothing is stored. The settings are worth using, but they don\u2019t replace keeping private details out.",
        ],
        takeaway: "Use the privacy settings, and still keep private details out.",
      },
      {
        id: "list-turn",
        title: "Your turn",
        goal: "Decide what to take out of a CV, then plan one request of your own.",
        reading: [
          "Before you paste, check what\u2019s in the message. A complaint email, a CV or a screenshot might contain details you\u2019ve forgotten are there. Keep passwords, bank codes and card details out. For private information from work, check which tools your workplace allows.",
          "Think of something you might ask AI to help with. Could you explain the problem using made-up details instead? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Before you paste, check what\u2019s in it.",
      },
    ],
  },
  "mum-its-me": {
    slug: "mum-its-me",
    title: "The voice note",
    reflections: [
      "Someone I could talk to about checking urgent messages is…",
      "The saved number I would use to reach them is…",
    ],
    steps: [
      {
        id: "mum-listen",
        title: "What is it asking?",
        goal: "Find every part of the voice note that is a reason to stop and check.",
        reading: [
          "On Tuesday evening, Maya\u2019s mum is making dinner when a voice note arrives from an unfamiliar number. \u201cHi Mum. It\u2019s me. My phone\u2019s broken. I\u2019ve borrowed someone\u2019s phone. I\u2019m stuck and need money to get home.\u201d An account number appears underneath. \u201cPlease send it now. I can\u2019t talk. I\u2019ll explain later.\u201d",
          "Listen to what a message asks you to do, not just how it sounds. Send money now. Keep it quiet. Don\u2019t call back. Those are reasons to stop and check.",
        ],
        takeaway: "Money, hurry and secrecy are reasons to stop and check.",
      },
      {
        id: "mum-check",
        title: "Check another way",
        goal: "Choose the safest way for Mum to check before she sends any money.",
        reading: [
          "Mum stops and opens her contacts. She calls the number she normally uses for Maya. Maya answers straight away: she\u2019s at the centre, looking for her keys.",
          "Replying to the message, or calling the number it came from, only reaches whoever sent it. A number you already had before the message arrived reaches the real person.",
        ],
        takeaway: "Call back using a number you already know.",
      },
      {
        id: "mum-copy",
        title: "How can a voice be copied?",
        goal: "Follow how a scammer could make a voice note that sounds like someone you know.",
        reading: [
          "The voice note was fake. AI can copy the sound of someone\u2019s voice using recordings of them speaking. A clip from a video online may give a scammer material to work with.",
          "\u201cBut it even sounds like the way you say \u2018Mum\u2019,\u201d says Mum. \u201cI know,\u201d Maya says. \u201cCalling me was the right thing to do.\u201d",
        ],
        takeaway: "A familiar voice isn\u2019t proof on its own.",
      },
      {
        id: "mum-codeword",
        title: "A family code word",
        goal: "Decide which would make a good family code word.",
        reading: [
          "The next time they speak as a family, they agree on a private code word: something they haven\u2019t shared online. If someone asks for urgent help, they can ask for that word as another check.",
          "A code word doesn\u2019t replace calling back. They still call back using a number they already know.",
        ],
        takeaway: "Pick something private that isn\u2019t online, and still call back.",
      },
      {
        id: "mum-turn",
        title: "Your turn",
        goal: "Decide what to do about an urgent message from \u201cyour manager\u201d, then plan who you would call.",
        reading: [
          "A message like this might sound like your child, your partner, a friend or even your manager. If you\u2019ve already sent money, contact your bank or payment service straight away using its official contact details, and tell them what happened.",
          "Think of someone you could talk to about checking urgent messages, and which saved number you would use to reach them. Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Stop, check another way, then act.",
      },
    ],
  },
  "the-video-in-the-group-chat": {
    slug: "the-video-in-the-group-chat",
    title: "The presenter's video",
    reflections: [
      "Something surprising I’ve seen in a group chat is…",
      "Before forwarding it, I could check…",
    ],
    steps: [
      {
        id: "video-spot",
        title: "What is the post asking?",
        goal: "Find every part of the post that is a reason to stop and check.",
        reading: [
          "On Wednesday morning, the centre’s group chat won’t stop buzzing. Someone has shared a video of a well-known TV presenter. “I don’t usually talk about money,” she says. “But this app doubled my savings in a month. Spaces are limited. Sign up today.”",
          "The replies start appearing. “Is this real?” “I’ve seen her on television.” “Sending this to my brother.” Then Mr Bello, who runs the chess club, asks Maya: “Should I try it?”",
        ],
        takeaway: "Easy money and a rush to act are reasons to take your time.",
      },
      {
        id: "video-source",
        title: "Where did it come from?",
        goal: "Choose how Maya should check the video.",
        reading: [
          "Maya replies, “Let’s check it first.” She looks at the account that posted the video. It has no clear connection to the presenter.",
          "Then she finds the presenter’s official page herself. Near the top is a warning: “There’s a fake video of me promoting an investment app. Please don’t send money.”",
        ],
        takeaway: "Check the person’s official page yourself, not the link in the post.",
      },
      {
        id: "video-look",
        title: "Can you tell by looking?",
        goal: "Decide what a normal-looking video tells you.",
        reading: [
          "The face looks familiar. The voice sounds familiar. But someone has made the presenter appear to say words she never said. This is often called a deepfake.",
          "You might spot something odd in a fake video: the mouth might move strangely, or the voice might sound flat. But some fakes look and sound convincing. You need more than a careful look at the face.",
        ],
        takeaway: "Nothing odd doesn’t mean nothing wrong.",
      },
      {
        id: "video-search",
        title: "Search with a screenshot",
        goal: "Follow the steps of a reverse image search.",
        reading: [
          "You can also try searching with a screenshot. This is called a reverse image search. It can help you find where a picture appeared before, perhaps in an older video with a completely different story.",
          "It won’t always find an answer. If you still can’t confirm something, you can leave it unshared.",
        ],
        takeaway: "Can’t confirm it? You can leave it unshared.",
      },
      {
        id: "video-turn",
        title: "Your turn",
        goal: "Decide what to do with a surprising post, then plan where you would check one.",
        reading: [
          "Before you pass on a surprising post, ask where it came from. Check the person’s official page and look for reliable reporting. And take your time when a video promises easy money and tells you to act quickly.",
          "Think of something surprising you’ve seen in a group chat, and where you could check it before forwarding it. Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Check before you forward.",
      },
    ],
  },
  "the-perfect-job-offer": {
    slug: "the-perfect-job-offer",
    title: "Sam's offer",
    reflections: [
      "Someone I would ask to look at an exciting offer with me is…",
      "One thing I would never pay or share before checking who’s behind an offer is…",
    ],
    steps: [
      {
        id: "job-flags",
        title: "Spot the red flags",
        goal: "Find every part of the recruiter’s messages that is a red flag.",
        reading: [
          "On Thursday evening, Maya’s nephew Sam spots a job that sounds ideal: an admin job, working from home, with flexible hours and good pay. He applies. Almost immediately, a message arrives from the company’s “AI recruiting assistant”, and a few minutes later there’s an offer letter with his name at the top.",
          "Then another message arrives. “To reserve your place, please pay a refundable training and equipment fee. Buy a gift card and send us the code within twenty-four hours. Please keep the offer confidential while we finish your paperwork.”",
        ],
        takeaway: "Money by gift card, a deadline and secrecy are red flags.",
      },
      {
        id: "job-polish",
        title: "Professional isn’t proof",
        goal: "Sort what tells you very little about an offer from what is a reason to check.",
        reading: [
          "“It looked so professional,” Sam says. AI can help scammers write smooth messages, answer questions quickly and produce convincing-looking documents.",
          "Good spelling and a smart logo give you very little to go on. Look at the request instead: what is it asking you to do, and how quickly?",
        ],
        takeaway: "Judge an offer by what it asks, not how it looks.",
      },
      {
        id: "job-check",
        title: "Check the company",
        goal: "Choose how Sam and Maya should check the company.",
        reading: [
          "Sam sends Maya a screenshot, and she calls him. He hasn’t paid anything yet. Together they search for the company themselves, away from the links in the message, looking for a genuine website and contact details they can check independently.",
          "Then they search the company’s name alongside the words “job scam”. Other people have received the same offer.",
        ],
        takeaway: "Find the company yourself, away from the message’s links.",
      },
      {
        id: "job-act",
        title: "Save, report, block",
        goal: "Work through what Sam does once he knows it’s a scam.",
        reading: [
          "Sam saves the messages, reports the advert to the job site and blocks the account. Saving the messages keeps a record if he needs it later. Reporting the advert helps the job site take it down before someone else pays.",
          "If he had already paid, he would need to contact the payment provider straight away.",
        ],
        takeaway: "Save, report and block. If you’ve paid, act straight away.",
      },
      {
        id: "job-turn",
        title: "Your turn",
        goal: "Decide what to do when an automated assistant asks for documents, then plan who you’d ask for a second opinion.",
        reading: [
          "You might meet a real automated assistant when applying for a job. Still check who’s behind it, especially before sharing identity documents, bank details or money.",
          "Imagine an exciting offer lands in your messages today. Who would you ask to look at it with you before you acted? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Check who’s behind it before you pay or share.",
      },
    ],
  },
  "the-summer-flyer": {
    slug: "the-summer-flyer",
    title: "The summer flyer",
    reflections: [
      "Something I might make with AI is…",
      "Before I share it, I would check…",
    ],
    steps: [
      {
        id: "summer-look",
        title: "Look more closely",
        goal: "Spot what all four AI pictures have in common.",
        reading: [
          "Rosa asks Maya to make a flyer for the centre’s summer programme. Maya asks an AI image tool for “families enjoying activities at a community centre”. Four colourful, cheerful pictures appear.",
          "Then she looks more closely. Every picture shows almost the same family: two young parents, two children, similar skin tones. Through the office window, the hall is full of other people: a grandmother collecting her grandson, an older member setting up a table, a wheelchair user chatting with a volunteer.",
        ],
        takeaway: "Look at who a picture includes, and who it leaves out.",
      },
      {
        id: "summer-pattern",
        title: "Spot the pattern",
        goal: "Work out why a chat tool keeps writing nurses as women.",
        reading: [
          "Maya’s friend Amina, who works in HR, explains: “AI learns patterns from examples. It can keep repeating some patterns and leave other people out.” This is one way bias can show up.",
          "You can notice it in pictures and in writing. Ask for a story about a nurse, and the tool might keep making the nurse a woman. Ask for a manager, and it might keep choosing a man. Those patterns can slip into what you make unless you look for them.",
        ],
        takeaway: "Bias can slip in unless you look for it.",
      },
      {
        id: "summer-prompt",
        title: "Ask for what you need",
        goal: "Add details to Maya’s request so the pictures include more people.",
        reading: [
          "Maya tries again. She describes different ages, backgrounds and family groups, including people with disabilities. The results are closer to what she needs.",
          "Describing the people you mean helps, but it doesn’t do the checking for you. Maya still looks at each picture before she uses it.",
        ],
        takeaway: "Describe who should be included, then check each result.",
      },
      {
        id: "summer-honest",
        title: "Honest and fair",
        goal: "Decide which choices about the flyer are fine and which to avoid.",
        reading: [
          "With permission from the people pictured, Maya uses some real open-day photos and adds one AI illustration. Following the centre’s rules, she adds a small note saying it was made with AI.",
          "A volunteer suggests a picture of the mayor joining in, though the mayor hasn’t agreed to come. Maya says no: people would think she’d been there. Get permission before using someone’s likeness or copying their voice, and be honest about AI help.",
        ],
        takeaway: "Get permission, be open about AI help, and don’t mislead.",
      },
      {
        id: "summer-turn",
        title: "Your turn",
        goal: "Decide what to do about a poster that shows only one kind of family, then plan something of your own.",
        reading: [
          "Before she goes home, Maya writes a checklist for the centre. Keep private details out. Check urgent requests. Look into surprising posts. Check offers before paying. And look carefully at what AI helps you create.",
          "Think of something you might make with AI. Who needs to feel included, and what would you check before sharing it? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Look carefully at what AI helps you create.",
      },
    ],
  },
  "how-did-my-keyboard-learn": {
    slug: "how-did-my-keyboard-learn",
    title: "The keyboard suggestion",
    reflections: [
      "A suggestion my phone often makes is…",
      "A time a suggestion got it wrong for me was…",
    ],
    steps: [
      {
        id: "kb-predict",
        title: "How did it know?",
        goal: "Guess the next word in a few messages, the way a keyboard does.",
        reading: [
          "On Saturday afternoon, Sam drops by the community centre. He has started a computing course, two evenings a week. Maya picks up her phone and types a message to Rosa: “See you at the…”. Her keyboard suggests “centre”. “That. How did it know?”",
          "“It learned patterns from examples,” Sam says. A keyboard suggestion is a prediction about which word is likely to come next, based on patterns in lots of text it has seen before.",
        ],
        takeaway: "A suggestion is a prediction based on patterns learned from examples.",
      },
      {
        id: "kb-train",
        title: "How a keyboard is trained",
        goal: "Step through how a keyboard learns to make better predictions.",
        reading: [
          "Before a keyboard can make suggestions, its makers train it using lots of text. During training, it makes predictions, checks them against the examples, and adjusts so it can make better predictions next time.",
          "That process is called machine learning. The examples it learns from are called training data. The trained system that makes the predictions is called a model. Nobody writes out every possible sentence: that would take forever.",
        ],
        takeaway: "Machine learning means predicting, checking and adjusting, using training data, to make a model.",
      },
      {
        id: "kb-test",
        title: "A fair test",
        goal: "Choose the fairest way to check whether a model has learned anything useful.",
        reading: [
          "“How do they know it’s learned anything useful?” Maya asks. “They test it with different examples,” says Sam. “Ones it didn’t practise on.”",
          "Think of revising with practice questions. If the exam repeats exactly the same questions, you might pass by remembering the answers. New questions help show whether you can use what you learned. AI needs that kind of check too.",
        ],
        takeaway: "A model is tested with new examples it didn’t practise on.",
      },
      {
        id: "kb-sort",
        title: "Using or training?",
        goal: "Sort everyday moments into using a model or training it.",
        reading: [
          "“But does every AI learn from me every time I use it?” Maya asks. “Not automatically.” Using a trained model and training it are different things. A chat tool can use what you said earlier in a conversation to answer your next question, but that doesn’t necessarily mean it has permanently learned it.",
          "Some keyboards also personalise suggestions using your typing, depending on the keyboard and its settings. That might help with a name or phrase you use often.",
        ],
        takeaway: "Using a model is not the same as training it.",
      },
      {
        id: "kb-turn",
        title: "When patterns let you down",
        goal: "Explain why a suggestion can be wrong, then think about your own phone.",
        reading: [
          "Maya types “Can Rosa bring the…” and the keyboard suggests “kids”. She needs the big tea urn. “Bring the kids” could be a more familiar pattern, and the keyboard hasn’t got enough information to know what she means. A suggestion can fit the words and still miss what you intended.",
          "Even after testing, a model can make mistakes. It might struggle with an unfamiliar name, a different way of speaking, or a situation missing from its examples. Maya ignores “kids” and types “tea urn”. Take a suggestion when it helps, and correct it when it doesn’t.",
        ],
        takeaway: "Suggestions can save time, but check they say what you meant.",
      },
    ],
  },
  "why-was-she-turned-down": {
    slug: "why-was-she-turned-down",
    title: "Lena's loan",
    reflections: [
      "If a computer helped turn me down, I would want the organisation to explain…",
      "One question I would ask about who a system gets wrong is…",
    ],
    steps: [
      {
        id: "loan-reasons",
        title: "What could explain it?",
        goal: "Choose every reason that could explain Lena’s refusal.",
        reading: [
          "Lena runs a small catering business. She applied for a loan for a bigger oven and was turned down almost immediately. All she was told was that she didn’t meet the criteria, and that an automated system assessed it. She has regular customers and a growing business, but neither she nor Maya knows what information the system used.",
          "An automated decision tells you how an application was assessed, not whether it was assessed fairly. There could be missing information, an error in her records, a lending rule, or a genuine concern about repayments. There could also be bias.",
        ],
        takeaway: "“The system decided” isn’t the whole explanation.",
      },
      {
        id: "loan-examples",
        title: "What did it learn from?",
        goal: "Follow how a lending system could learn from past records.",
        reading: [
          "A system like this might use a model trained on past loan records: details about applications, and what happened with repayments. The model looks for patterns that help it predict whether a new loan will be repaid.",
          "But the examples matter. Imagine most of them came from businesses with shops. Lena works from her home kitchen, so the system might handle businesses like hers less reliably. That is one possible problem, though it doesn’t tell us why Lena was rejected.",
        ],
        takeaway: "A model is only as good as the examples it learned from.",
      },
      {
        id: "loan-measure",
        title: "Easy to measure",
        goal: "Decide which information gives a fair picture of a business and which could mislead.",
        reading: [
          "Bias can mean a system repeatedly puts some people at an unfair disadvantage. It can start with gaps in the examples. It can also come from unfair patterns in the past, or from choosing information that gives a misleading picture.",
          "Imagine judging how successful a business is mainly by how large its premises are. A small home kitchen could serve plenty of happy customers, while a large shop could be struggling. The thing that’s easy to measure may give the wrong impression.",
        ],
        takeaway: "The easiest thing to measure isn’t always the right one.",
      },
      {
        id: "loan-groups",
        title: "Who does it get wrong?",
        goal: "Choose the question to ask about a system’s test results.",
        reading: [
          "“So testing the system means more than counting how often it gets things right?” Maya asks. “Yes,” says Sam. “You also need to ask who it gets things wrong for.”",
          "A system could perform well overall while making far more mistakes for a smaller group. A single score can hide that, so good testing looks at how different groups of people are affected.",
        ],
        takeaway: "Ask who a system gets wrong, not just how often it’s right.",
      },
      {
        id: "loan-turn",
        title: "Your turn",
        goal: "Choose the message Lena should send, then plan what you would ask.",
        reading: [
          "Lena contacts the lender: “Please explain the main reasons for the decision. Can I check the information you used? And is there a review process?” She takes her accounts and recent orders with her. We don’t know whether the decision will change, but she knows what to ask.",
          "Think about an application for a job, a loan or a place on a course. If a computer helped turn you down, what would you want the organisation to explain? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Ask for the reasons, the information used and a review.",
      },
    ],
  },
  "which-tool-for-which-job": {
    slug: "which-tool-for-which-job",
    title: "Rosa's three jobs",
    reflections: [
      "Something I do regularly that a tool could help with is…",
      "The part that still needs my judgement is…",
    ],
    steps: [
      {
        id: "tool-sort",
        title: "Rule, prediction or new content?",
        goal: "Sort six jobs by what each one needs.",
        reading: [
          "On Wednesday, Rosa arrives at Maya’s desk with three jobs: remind volunteers about Monday’s meeting, sort the feedback from the summer programme, and draft a thank-you letter for donors. “Could AI help?” Sam, on speaker, says to start with what each job needs.",
          "Some jobs need a rule that someone has written: when the clock reaches nine on Monday, send the saved reminder. Some need a prediction learned from examples, like a spam filter or a journey planner. And some need new content, like a drafted letter or an illustration. One app can combine them.",
        ],
        takeaway: "Start with what the job needs, not with the tool.",
      },
      {
        id: "tool-reminder",
        title: "The reminder",
        goal: "Choose the simplest way to handle Rosa’s meeting reminder.",
        reading: [
          "Rosa already knows the reminder message and when it should go. Nothing needs to be guessed, and nothing new needs to be written each week.",
          "That makes it a job for a simple rule: a scheduled message. You don’t have to choose a tool just because it has AI in its name.",
        ],
        takeaway: "If you know the message and the time, a rule can do it.",
      },
      {
        id: "tool-oneoff",
        title: "The one that appears once",
        goal: "Find the serious comment a summary of the main themes could miss.",
        reading: [
          "Two hundred people have written comments. Some mention the food, some the timetable, and others want more activities for children. An AI tool could help organise the comments and suggest the main themes.",
          "But Maya remembers the checklist that missed the first-aid requirement. “What if it misses a complaint because only one person raised it?” That could matter, especially if it’s about access or safety.",
        ],
        takeaway: "Check the themes, and look for serious concerns even if they appear once.",
      },
      {
        id: "tool-checks",
        title: "Before you use it",
        goal: "Choose the checks Rosa and Maya should make before using AI on the feedback.",
        reading: [
          "They decide to use an approved tool, remove personal details, and check the suggested themes against the comments. They’ll also look specifically for serious concerns, even if those appear only once.",
          "For the thank-you letter, Rosa gives the writing tool the purpose, the tone and the facts it needs. She checks the claims, changes a few phrases and adds the recipients’ details in the centre’s own system.",
        ],
        takeaway: "Let the tool help, and decide who checks the result.",
      },
      {
        id: "tool-turn",
        title: "Your turn",
        goal: "Decide what to suggest when someone wants AI for everything, then plan a job of your own.",
        reading: [
          "Ask what the job involves. Is there a clear rule? Are you estimating something from patterns? Are you creating a draft? Then ask what would happen if the result were wrong, and who needs to check it.",
          "Think of something you do regularly. Which part could a tool help with, and which part needs your judgement? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Choose by the job, then decide who checks.",
      },
    ],
  },
  "the-assistant-that-booked-the-wrong-hall": {
    slug: "the-assistant-that-booked-the-wrong-hall",
    title: "Theo's booking",
    reflections: [
      "A task I might give an AI agent is…",
      "I would want it to stop and ask me before it…",
    ],
    steps: [
      {
        id: "agent-stop",
        title: "Where should it stop?",
        goal: "Choose the steps where the tool should stop and wait for Theo.",
        reading: [
          "On Thursday, Sam’s classmate Theo is organising an end-of-course party. He asks an AI tool that can use websites and make bookings: “Find a hall for forty people on the twelfth, near the college. Book it and pay the deposit.” The tool has a payment method, and Theo has allowed it to proceed. He goes to make tea.",
          "When he comes back, there’s a confirmation. Then he reads the address. The tool has booked a hall with the same name, near a different college, two hours away. “You hadn’t given it the address,” Sam says. “And it could pay before you checked.”",
        ],
        takeaway: "Let a tool search and compare. Have it stop before booking or paying.",
      },
      {
        id: "agent-kinds",
        title: "Assistant, workflow or agent?",
        goal: "Sort five helpers into assistant, workflow or agent.",
        reading: [
          "An assistant can suggest or prepare something. You ask for an invitation, it writes a draft, and you decide what happens next. A workflow connects steps someone has set up in advance: when a booking form arrives, save the details and send a confirmation. Some workflows include AI along the way.",
          "An agent has more freedom to choose its next step. It might search for halls, compare prices, open a booking page and fill in a form. If one hall is unavailable, it might try another, within the tools and permissions it has.",
        ],
        takeaway: "The more a tool chooses for itself, the more it matters where you check.",
      },
      {
        id: "agent-request",
        title: "A better request",
        goal: "Choose the instruction Theo should give the tool next time.",
        reading: [
          "An agent’s flexibility can help, but a wrong assumption can carry through several steps. For Theo, the wrong location led to the wrong booking, and then to a payment. Getting the deposit back will depend on the booking terms.",
          "Next time, Theo gives the exact college address, the full date, his budget and the access requirements. Then he adds: “Find three options. Show me the addresses, total costs and cancellation terms. Wait for my approval before booking or paying.”",
        ],
        takeaway: "Give exact details, and say where the tool must wait for you.",
      },
      {
        id: "agent-permissions",
        title: "Set the permissions",
        goal: "Switch on only the permissions the tool needs to compare venues.",
        reading: [
          "Clear instructions help, but permissions matter too. If a tool only needs to compare venues, give it access for that job. It doesn’t need your payment method or your email account to do that.",
          "Use approval controls where they are available, and check what a tool can actually do before you start. Settings and controls vary from tool to tool, so look before you hand over a task.",
        ],
        takeaway: "Give a tool only the access the job needs.",
      },
      {
        id: "agent-turn",
        title: "Your turn",
        goal: "Decide what to do when a tool offers to delete files, then plan a task of your own.",
        reading: [
          "For an important action, look at the exact details. Who will receive the message? Which booking will be paid for? Which files will be deleted? Theo takes a sip of his now-cold tea: “Next time, I’m checking the address before celebrating.”",
          "Think of a task you might give an AI agent. What could it do by itself, and where should it wait for you? Any notes you write here are private and stay on this device.",
        ],
        takeaway: "Before anything is sent, paid or deleted, look at it yourself.",
      },
    ],
  },
};
