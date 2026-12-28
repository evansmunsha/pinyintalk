// proxy.ts sends /people/[id] to /people-rebuilt/[id]. If that rewrite is ever removed,
// this file shows the very same page, so blocks and privacy rules can never differ.
export { default } from "@/app/(app)/people-rebuilt/[id]/page";
