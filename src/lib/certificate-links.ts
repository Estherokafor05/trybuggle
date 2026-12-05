// Links for sharing a certificate. Pure functions, safe in the browser.
type Shareable = { code: string; completedOn: string };

/** LinkedIn's "Add licence or certification" form, filled in. */
export function linkedInAddUrl(certificate: Shareable, title: string, verifyUrl: string) {
  const issued = new Date(certificate.completedOn);
  const query = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: title,
    organizationName: "Buggle Learn",
    issueYear: String(issued.getUTCFullYear()),
    issueMonth: String(issued.getUTCMonth() + 1),
    certUrl: verifyUrl,
    certId: certificate.code,
  });
  return `https://www.linkedin.com/profile/add?${query}`;
}

export const linkedInShareUrl = (verifyUrl: string) =>
  `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: verifyUrl })}`;

/** The words that go with a shared certificate. */
export const shareMessage = (title: string) => `I've just completed ${title} with Buggle Learn and earned my certificate! 🎉`;

export const whatsAppShareUrl = (title: string, verifyUrl: string) =>
  `https://wa.me/?${new URLSearchParams({ text: `${shareMessage(title)} ${verifyUrl}` })}`;

export const xShareUrl = (title: string, verifyUrl: string) =>
  `https://x.com/intent/post?${new URLSearchParams({ text: shareMessage(title), url: verifyUrl })}`;

export const facebookShareUrl = (verifyUrl: string) =>
  `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: verifyUrl })}`;

export const emailShareUrl = (title: string, verifyUrl: string) =>
  `mailto:?subject=${encodeURIComponent(`My ${title} certificate`)}&body=${encodeURIComponent(`${shareMessage(title)}\n\nYou can check it here: ${verifyUrl}`)}`;
