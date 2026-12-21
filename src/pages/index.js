import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import HomepageProjects from '@site/src/components/HomepageProjects';
import styles from './index.module.css';

export default function Home() {
  return (
    <Layout
      title="Fun side projects by Anish and Bowen"
      description="Curiosity Labs — fun side projects built by Anish and Bowen. Just building stuff for fun.">
      <header className={styles.hero}>
        <div className="container">
          <h1 className={styles.heroTitle}>Curiosity Labs</h1>
          <p className={styles.heroTagline}>
            Fun side projects built by Anish and Bowen.
            <br />
            Just building stuff for fun — and writing it down so it stays findable.
          </p>
          <div>
            <Link className="button button--secondary button--lg" to="/docs">
              Browse the showcase
            </Link>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <div className="container">
          <h2 className={styles.sectionTitle}>What’s on the shelf</h2>
          <HomepageProjects />
        </div>
      </main>
    </Layout>
  );
}