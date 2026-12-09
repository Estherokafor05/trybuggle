import day from "../../../public/lessons/maya-day/narration.json";
import foundations from "../../../public/lessons/what-is-ai/narration.json";
import history from "../../../public/lessons/before-chatgpt/narration.json";
import software from "../../../public/lessons/ai-or-software/narration.json";
import charge from "../../../public/lessons/what-ai-can-do/narration.json";
import helper from "../../../public/lessons/a-new-helper/narration.json";
import email from "../../../public/lessons/the-email-that-said-nothing/narration.json";
import flyer from "../../../public/lessons/three-tries-at-the-flyer/narration.json";
import pages from "../../../public/lessons/thirty-pages-by-friday/narration.json";
import grant from "../../../public/lessons/the-grant-that-didnt-exist/narration.json";
import volunteer from "../../../public/lessons/the-volunteer-list/narration.json";
import mum from "../../../public/lessons/mum-its-me/narration.json";
import groupChat from "../../../public/lessons/the-video-in-the-group-chat/narration.json";
import jobOffer from "../../../public/lessons/the-perfect-job-offer/narration.json";
import summerFlyer from "../../../public/lessons/the-summer-flyer/narration.json";
import keyboard from "../../../public/lessons/how-did-my-keyboard-learn/narration.json";
import turnedDown from "../../../public/lessons/why-was-she-turned-down/narration.json";
import whichTool from "../../../public/lessons/which-tool-for-which-job/narration.json";
import wrongHall from "../../../public/lessons/the-assistant-that-booked-the-wrong-hall/narration.json";
export type StoryNarration = {
  duration: number;
  scenes: { id: string; start: number; end: number }[];
  cues: { text: string; scene: string; start: number; end: number }[];
};
export const stories: Record<
  string,
  {
    root: string;
    mediaVersion: string;
    narration: StoryNarration;
    title: string;
    introduction: string;
  }
> = {
  "what-counts-as-ai": {
    root: "/lessons/what-is-ai/",
    mediaVersion: "?v=20261112-1",
    narration: foundations,
    title: "What is AI?",
    introduction:
      "Join Maya as she explores familiar tools, tries a first draft and checks a detail that does not look right.",
  },
  "ai-in-your-day": {
    root: "/lessons/maya-day/",
    mediaVersion: "?v=a2cb24cf",
    narration: day,
    title: "A day with Maya",
    introduction:
      "Maya is preparing an evening photography club. Watch how she uses familiar tools and checks what they tell her.",
  },
  "before-chatgpt": {
    root: "/lessons/before-chatgpt/",
    mediaVersion: "?v=20261112-3",
    narration: history,
    title: "AI did not start with ChatGPT",
    introduction:
      "Sarah, a pharmacist, thought AI began with ChatGPT. Travel back to the 1950s with her and follow the story to today.",
  },
  "ai-or-software": {
    root: "/lessons/ai-or-software/",
    mediaVersion: "?v=20261112-1",
    narration: software,
    title: "AI or ordinary software?",
    introduction:
      "Daniel, a receptionist, uses four tools that all work automatically. Find out which ones use AI, and how to tell.",
  },
  "what-ai-can-do": {
    root: "/lessons/what-ai-can-do/",
    mediaVersion: "?v=20261112-1",
    narration: charge,
    title: "Where you stay in charge",
    introduction:
      "Amina, who works in HR, uses an approved AI assistant to prepare for interviews. See what it does well, and what she checks.",
  },
  "a-new-helper": {
    root: "/lessons/a-new-helper/",
    mediaVersion: "?v=20261113-1",
    narration: helper,
    title: "A new helper",
    introduction:
      "Maya has three weeks to organise an open day. Her colleague Leo shows her an AI chat tool, and its first draft sounds perfect.",
  },
  "the-email-that-said-nothing": {
    root: "/lessons/the-email-that-said-nothing/",
    mediaVersion: "?v=20261113-1",
    narration: email,
    title: "The email that said nothing",
    introduction:
      "Maya asks a chat tool to write an invitation and gets a friendly email that says almost nothing, with a date she never gave. What was missing?",
  },
  "three-tries-at-the-flyer": {
    root: "/lessons/three-tries-at-the-flyer/",
    mediaVersion: "?v=20261113-1",
    narration: flyer,
    title: "Three tries at the flyer",
    introduction:
      "Maya's open day flyer has all the right details, but nobody will read it on their way out. Instead of starting again, she keeps the conversation going.",
  },
  "thirty-pages-by-friday": {
    root: "/lessons/thirty-pages-by-friday/",
    mediaVersion: "?v=20261114-1",
    narration: pages,
    title: "Thirty pages by Friday",
    introduction:
      "Rosa needs a safety checklist from a thirty-page guide by Friday. The chat tool's checklist looks ready to send. Would you send it?",
  },
  "the-grant-that-didnt-exist": {
    root: "/lessons/the-grant-that-didnt-exist/",
    mediaVersion: "?v=20261114-1",
    narration: grant,
    title: "The grant that didn't exist",
    introduction:
      "The open day budget is almost gone. A chat tool finds Maya a grant that sounds made for them, with a name, an amount and a link. What would you check?",
  },
  "the-volunteer-list": {
    root: "/lessons/the-volunteer-list/",
    mediaVersion: "?v=20261204-1",
    narration: volunteer,
    title: "The volunteer list",
    introduction:
      "Grace, a new volunteer, has a messy members list to tidy. She pastes the whole thing into an AI chat tool, names, phone numbers and addresses included. What should she do before she sends it?",
  },
  "mum-its-me": {
    root: "/lessons/mum-its-me/",
    mediaVersion: "?v=20261207-1",
    narration: mum,
    title: "Mum, it's me",
    introduction:
      "Maya's mum is making dinner when a voice note arrives from an unfamiliar number. It sounds just like Maya, and she needs money to get home. What should Mum do before she sends it?",
  },
  "the-video-in-the-group-chat": {
    root: "/lessons/the-video-in-the-group-chat/",
    mediaVersion: "?v=20261207-1",
    narration: groupChat,
    title: "The video in the group chat",
    introduction:
      "A video of a well-known TV presenter is spreading through the centre's group chat. She says an app doubled her savings. Mr Bello asks Maya whether he should try it. What would you tell him?",
  },
  "the-perfect-job-offer": {
    root: "/lessons/the-perfect-job-offer/",
    mediaVersion: "?v=20261207-1",
    narration: jobOffer,
    title: "The perfect job offer",
    introduction:
      "Maya's nephew Sam has been job hunting for weeks. An AI recruiting assistant offers him an ideal job within minutes, then asks him to pay a fee by gift card. What should he do next?",
  },
  "the-summer-flyer": {
    root: "/lessons/the-summer-flyer/",
    mediaVersion: "?v=20261207-1",
    narration: summerFlyer,
    title: "The summer flyer",
    introduction:
      "Rosa asks Maya for a summer programme flyer. An AI image tool makes four cheerful pictures, but they all show almost the same family. What should Maya do with them?",
  },
  "how-did-my-keyboard-learn": {
    root: "/lessons/how-did-my-keyboard-learn/",
    mediaVersion: "?v=20261207-1",
    narration: keyboard,
    title: "How did my keyboard learn my words?",
    introduction:
      "Maya's phone keyboard suggests the right word before she has typed it. Sam, who has just started a computing course, explains how. Then the keyboard suggests the wrong word. Why?",
  },
  "why-was-she-turned-down": {
    root: "/lessons/why-was-she-turned-down/",
    mediaVersion: "?v=20261207-1",
    narration: turnedDown,
    title: "Why was she turned down?",
    introduction:
      "Lena runs a small catering business from her home kitchen. Her loan application is turned down almost immediately by an automated system, with no real explanation. Does that tell us it was assessed fairly?",
  },
  "which-tool-for-which-job": {
    root: "/lessons/which-tool-for-which-job/",
    mediaVersion: "?v=20261207-1",
    narration: whichTool,
    title: "Which tool for which job?",
    introduction:
      "Rosa has three jobs and one question: could AI help? Sam joins on speaker to sort out what each job needs. Which one could a simple scheduled message handle?",
  },
  "the-assistant-that-booked-the-wrong-hall": {
    root: "/lessons/the-assistant-that-booked-the-wrong-hall/",
    mediaVersion: "?v=20261207-1",
    narration: wrongHall,
    title: "The assistant that booked the wrong hall",
    introduction:
      "Sam's classmate Theo asks an AI tool to find a hall, book it and pay the deposit, then goes to make tea. When he comes back, the booking is done. Then he reads the address. Where should the tool have stopped and asked him?",
  },
};
