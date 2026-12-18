// HatBadal — professional HTML email template shared by every
// notification event. Brand green header with the site logo,
// warm paper body, one clear button. Inline styles only, table
// layout, so Gmail/Outlook render it the same. Plain text is
// always sent alongside as the fallback part.

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderEmailHtml(input: {
  bn: boolean;
  title: string;
  body: string;
  link: string;
  logoUrl: string;
}): string {
  const { bn, title, body, link, logoUrl } = input;
  const button = bn ? "হাতবদলে দেখুন" : "View on HatBadal";
  const footer = bn
    ? "এই ইমেইল বন্ধ করতে প্রোফাইলের নোটিফিকেশন পছন্দ থেকে ইমেইল নোটিফিকেশন বন্ধ করুন।"
    : "To stop these emails, turn off email notifications in your profile notification preferences.";
  const bodyHtml = body
    ? `<p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#3d4a42;">${esc(body)}</p>`
    : "";
  return `<!doctype html>
<html lang="${bn ? "bn" : "en"}">
<body style="margin:0;padding:0;background:#faf7f0;font-family:'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf7f0;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid #e5ded0;border-radius:12px;overflow:hidden;">
<tr><td style="background:#1f5a44;padding:20px 28px;">
<img src="${esc(logoUrl)}" alt="হাতবদল · HatBadal" height="40" style="display:block;height:40px;width:auto;border:0;">
</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 14px;font-size:20px;line-height:1.5;color:#1c2b23;">${esc(title)}</h1>
${bodyHtml}
<a href="${esc(link)}" style="display:inline-block;background:#1f5a44;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:12px 22px;border-radius:8px;">${button}</a>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #eee6d8;">
<p style="margin:0;font-size:13px;line-height:1.6;color:#7a857d;">${footer}</p>
<p style="margin:8px 0 0;font-size:13px;color:#7a857d;">হাতবদল · HatBadal — <a href="${esc(link.split("/").slice(0, 3).join("/"))}" style="color:#1f5a44;text-decoration:none;">hatbadal.com</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Sample content per event for the admin template test. */
export const EMAIL_TEMPLATE_SAMPLES: Record<
  string,
  { labelBn: string; labelEn: string; titleBn: string; titleEn: string; bodyBn: string; bodyEn: string; path: string }
> = {
  NEW_PROPOSAL: {
    labelBn: "নতুন প্রস্তাব",
    labelEn: "New proposal",
    titleBn: "আপনার বইয়ে নতুন প্রস্তাব এসেছে",
    titleEn: "New proposal on your book",
    bodyBn: "HSC পদার্থবিজ্ঞান ১ম পত্র বইয়ে একজন প্রস্তাব পাঠিয়েছেন। প্রস্তাব দেখে সিদ্ধান্ত নিন।",
    bodyEn: "Someone sent a proposal on HSC Physics 1st Paper. Review it and decide.",
    path: "/proposals",
  },
  ACCEPTED: {
    labelBn: "প্রস্তাব গ্রহণ",
    labelEn: "Proposal accepted",
    titleBn: "আপনার প্রস্তাব গ্রহণ করা হয়েছে",
    titleEn: "Your proposal was accepted",
    bodyBn: "বিক্রেতা আপনার প্রস্তাব গ্রহণ করেছেন। এখন যোগাযোগের তথ্য দেখে দেখা করার সময় ঠিক করুন।",
    bodyEn: "The seller accepted your proposal. See the contact details and fix a meetup time.",
    path: "/proposals",
  },
  TUTOR_CONTACT_REQUEST: {
    labelBn: "টিউটর যোগাযোগ",
    labelEn: "Tutor contact request",
    titleBn: "টিউটর যোগাযোগের অনুরোধ এসেছে",
    titleEn: "Tutor contact request received",
    bodyBn: "একজন অভিভাবক আপনার সাথে যোগাযোগ করতে চান। অনুরোধ দেখে সিদ্ধান্ত নিন।",
    bodyEn: "A guardian wants to contact you. Review the request and decide.",
    path: "/profile/tutor",
  },
  TUTOR_APPLICATION: {
    labelBn: "টিউটর আবেদন",
    labelEn: "Tutor application",
    titleBn: "আপনার চাহিদায় টিউটর আবেদন করেছেন",
    titleEn: "A tutor applied to your requirement",
    bodyBn: "একজন যাচাই করা টিউটর আপনার চাহিদায় আবেদন করেছেন। প্রোফাইল দেখে সিদ্ধান্ত নিন।",
    bodyEn: "A verified tutor applied to your requirement. Review the profile and decide.",
    path: "/profile/guardian",
  },
  TUTOR_MATCH: {
    labelBn: "টিউটর মিল",
    labelEn: "Tutor match",
    titleBn: "আপনার জন্য মিলে যাওয়া টিউটর পাওয়া গেছে",
    titleEn: "A matching tutor was found for you",
    bodyBn: "আপনার বিষয়, শ্রেণি আর এলাকার সাথে মিলে যাওয়া টিউটর পাওয়া গেছে।",
    bodyEn: "A tutor matching your subject, class and area was found.",
    path: "/tutors",
  },
  LISTING_APPROVED: {
    labelBn: "লিস্টিং অনুমোদন",
    labelEn: "Listing approved",
    titleBn: "আপনার লিস্টিং অনুমোদিত হয়েছে",
    titleEn: "Your listing was approved",
    bodyBn: "আপনার বই এখন সবার জন্য প্রকাশিত। প্রস্তাব এলে জানানো হবে।",
    bodyEn: "Your book is now public. You will be notified when proposals arrive.",
    path: "/my-listings",
  },
  LISTING_REJECTED: {
    labelBn: "লিস্টিং প্রত্যাখ্যান",
    labelEn: "Listing rejected",
    titleBn: "আপনার লিস্টিং অনুমোদিত হয়নি",
    titleEn: "Your listing was not approved",
    bodyBn: "ছবি অস্পষ্ট হওয়ায় লিস্টিংটি অনুমোদিত হয়নি। ঠিক করে আবার পাঠান।",
    bodyEn: "The listing was not approved because the photo is unclear. Fix it and resubmit.",
    path: "/my-listings",
  },
};
