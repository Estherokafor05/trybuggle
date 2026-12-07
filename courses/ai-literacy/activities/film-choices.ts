// The "Your choice" moments in the Module 2 and 3 films. The film pauses at the end of
// its "choice" scene and asks the learner to choose. Unscored practice.
import type { Option } from "@/components/blocks/Blocks";
import type { FilmChoice } from "@/components/story/StoryPlayer";
import { missing } from "./EmailActivities";
import { nextMessages } from "./FlyerActivities";
import { checks } from "./GrantActivities";
import { sendOptions } from "./PagesActivities";
import { sendChoice } from "./VolunteerActivities";
import { mumChoice } from "./MumActivities";
import { videoChoice } from "./GroupChatActivities";
import { jobChoice } from "./JobActivities";
import { summerChoice } from "./SummerActivities";
import { keyboardChoice } from "./KeyboardActivities";
import { loanChoice } from "./LoanActivities";
import { toolChoice } from "./ToolActivities";
import { agentChoice } from "./AgentActivities";

export type { FilmChoice };

const confident: Option[] = [
  { id: "yes", text: "Yes. It sounds sure, so it is probably right.", feedback: "Sounding sure is not the same as being right. A chat tool can sound just as confident when it is wrong." },
  { id: "check", text: "No. Check the details someone will rely on before using it.", correct: true, feedback: "Watch what Maya spots next." },
  { id: "polish", text: "Ask the chat tool to make it sound even better.", feedback: "Better wording does not make the facts any truer." },
];

export const filmChoices: Record<string, FilmChoice> = {
  "a-new-helper": { question: "If an answer sounds this confident, is that enough to trust what it says?", options: confident },
  "the-email-that-said-nothing": { question: "What could Maya add to make the biggest difference?", options: missing },
  "three-tries-at-the-flyer": { question: "What would you say to the chat tool next?", options: nextMessages },
  "thirty-pages-by-friday": { question: "Would you send it? What should Maya do?", options: sendOptions },
  "the-grant-that-didnt-exist": { question: "Before Maya sends her report, what would you check?", options: checks },
  "the-volunteer-list": { question: "What should Grace do before she sends it?", options: sendChoice },
  "mum-its-me": { question: "What should Mum do before sending the money?", options: mumChoice },
  "the-video-in-the-group-chat": { question: "What would you tell him?", options: videoChoice },
  "the-perfect-job-offer": { question: "What should Sam do next?", options: jobChoice },
  "the-summer-flyer": { question: "What should Maya do with the pictures?", options: summerChoice },
  "how-did-my-keyboard-learn": { question: "Why might the keyboard suggest the wrong word?", options: keyboardChoice },
  "why-was-she-turned-down": { question: "Does an automated decision tell us that Lena\u2019s application was assessed fairly?", options: loanChoice },
  "which-tool-for-which-job": { question: "Which of Rosa\u2019s jobs could a simple scheduled message handle?", options: toolChoice },
  "the-assistant-that-booked-the-wrong-hall": { question: "Where would you have wanted the tool to stop and ask Theo?", options: agentChoice },
};
