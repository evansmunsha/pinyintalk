import { SiteFooter } from "@/components/SiteFooter";
import styles from "./signup.module.css";

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.signupLayout}>
      {children}
      <SiteFooter />
    </div>
  );
}
