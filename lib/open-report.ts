export type ReportTarget = { type: "post_owner"; targetId: string };
export type ReportRequest = { exactText: string; target?: ReportTarget; labelKey?: string };

export const REPORT_EVENT = "pinyin-talk-report";

// Opens the "Report a mistake" popup (components/ReportPopup.tsx) for these words. Every small flag calls it.
export function openReport(request: ReportRequest): void {
  window.dispatchEvent(new CustomEvent<ReportRequest>(REPORT_EVENT, { detail: request }));
}
