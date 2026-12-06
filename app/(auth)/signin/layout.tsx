import styles from "./signin.module.css";

export default function SigninLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.signinLayout}>
      {children}
    </div>
  );
}
