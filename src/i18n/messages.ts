// Words in the site's menus, one set per language. Every language must have
// every key; TypeScript checks this.
import type { Locale } from "./locales";

const en = {
  "nav.home": "Home",
  "nav.welcome": "Welcome",
  "nav.module1": "Module 1",
  "nav.modules": "All modules",
  "nav.forum": "Forum",
  "nav.dashboard": "Dashboard",
  "nav.myLearning": "My learning",
  "nav.deepDive": "Deep Dive",
  "nav.account": "My account",
  "nav.logIn": "Log in",
  "nav.signUp": "Sign up",
  "nav.menu": "Menu",
  "nav.main": "Main navigation",
  "nav.signedInAs": "Signed in as",
  "footer.tagline": "Understand AI. Learn how to use it.",
  "footer.modules": "All modules",
  "footer.howItWorks": "How it works",
  "footer.verify": "Check a certificate",
  "footer.organisations": "For organisations",
  "footer.pricing": "Prices",
  "footer.gifts": "Gifts",
  "footer.help": "Help",
  "footer.privacy": "Privacy",
  "footer.terms": "Terms",
  "footer.nav": "Footer navigation",
  "newsletter.title": "The Buggle Learn newsletter",
  "newsletter.pitch": "One real AI story and one habit to stay safe, every two weeks. Stop any time.",
  "newsletter.oneClick": "Get the newsletter",
  "newsletter.subscribe": "Subscribe",
  "newsletter.working": "One moment…",
  "newsletter.subscribed": "You're subscribed",
  "newsletter.manage": "Manage",
  "newsletter.checkInbox": "Check your inbox and confirm to finish.",
  "newsletter.emailLabel": "Your email address",
  "newsletter.emailPlaceholder": "Your email address",
  "newsletter.error": "Something went wrong. Please try again.",
};

export type MessageKey = keyof typeof en;
export const messages: Record<Locale, Record<MessageKey, string>> = { en };
