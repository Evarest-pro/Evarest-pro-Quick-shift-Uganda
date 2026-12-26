// The phone's tabs, defined once for the native tab bar and Quick view's bottom bar.
import type { Role } from "./workspace";

export function tabsFor(role: Role | null) {
  const business = role === "business";
  return [
    { name: "index", title: business ? "My shifts" : "Shifts", sf: { default: "briefcase", selected: "briefcase.fill" }, md: "work" },
    { name: "applications", title: business ? "Applicants" : "Applications", sf: { default: "tray", selected: "tray.fill" }, md: "inbox" },
    { name: "profile", title: "Profile", sf: { default: "person", selected: "person.fill" }, md: "person" },
  ] as const;
}
