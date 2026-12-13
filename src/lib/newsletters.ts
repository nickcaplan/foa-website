import { ordinalDateFormatter } from "./dates";
import { withBase } from "./urls";

export const formatNewsletterDate = ordinalDateFormatter({ weekday: "long", timeZone: "UTC" });
export const newsletterName = (title: string) => title === "Christmas Round-up" ? "Christmas Round\u2011up" : `${title.replace(/\s+News$/, "").trim()} Newsletter`;
export const newsletterIssueUrl = (id: string) => withBase(`/newsletter/${id}/`);
