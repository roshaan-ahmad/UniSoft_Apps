import styles from "./page.module.css";
import link from "next/link"

export default function Home() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <link path="/esheets"></link>
      </main>
    </div>
  );
}
